import type { FastifyInstance } from 'fastify';
import { db } from '../db/db';
import { verifyToken, verifyTokenAndAuthorization } from '../middleware/verifyToken';
import {
  pingSchema,
  getPlayerStatsSchema,
  getDaily7StatsSchema,
  getMatchStatsSchema,
  getTournamentsSchema,
  getLast28DaysSchema,
  getPlayerStatsByIdSchema,
  getMatchesCountSchema,
  getUserMatchesSchema,
  getUserRankSchema,
  getWinLossSchema
} from '../schemas/systemSchemas';

export async function systemRoutes(fastify: FastifyInstance) {
  // health/ping
  fastify.get('/ping', { schema: pingSchema }, async () => ({ 
    message: 'Pong! 🏓', 
    timestamp: new Date().toISOString() 
  }));

  // stats endpoints (protected)
  fastify.get('/stats/player', { 
    preHandler: verifyToken,
    schema: getPlayerStatsSchema
  }, (_req, reply) => {
    db.all('SELECT * FROM player_stats', [], (err, rows) => {
      if (err) return reply.code(500).send({ error: 'db error' });
      return reply.send(rows);
    });
  });


  fastify.get('/stats/playerId/', { 
    preHandler: verifyToken,
    schema: getPlayerStatsByIdSchema
  }, (req, reply) => {
    const userId = Number((req.query as any).userId);
    db.get('SELECT * FROM player_stats WHERE user_id = ?', [userId], (err, rows) => {
      if (err) return reply.code(500).send({ error: 'db error' });
      if (!rows) return reply.code(404).send({ error: 'user stats not found' });
      return reply.send(rows);
    });
  });

  fastify.get('/stats/player/daily7', { 
    preHandler: verifyToken,
    schema: getDaily7StatsSchema
  }, (req, reply) => {
    const userId = Number((req.query as any).userId);
    if (!userId) return reply.code(400).send({ error: 'userId required' });
    import('../models/PlayerStats').then(m => {
      m.getLast7DayDailyStats(userId, (err, data) => {
        if (err) return reply.code(500).send({ error: 'db error' });
        reply.send(data);
      });
    });
  });


  // all pages

  fastify.get('/stats/matches_count/all/', {
    preHandler: verifyToken,
    schema: getMatchesCountSchema
  }, (_req, reply) => {
    
    const { id} = _req.query as { id ?: number };
    db.get(
      'SELECT COUNT(*) as count FROM game_results WHERE player1_user_id = ? OR player2_user_id = ?',
      [id, id],
      (err, row: { count: number }) => {
        if (err) {
          return reply.code(500).send({ error: 'db error' });
        }
        return reply.send({ total_matches: row.count });
      }
    );
  })

  // all user matches
  fastify.get('/stats/matches/', { 
    preHandler: verifyToken,
    schema: getUserMatchesSchema
  }, async (_req, reply) => {

    
    const { page = 1, limit = 5, id} = _req.query as { page?: number; limit?: number, id ?: number };
    if (!id) return reply.code(401).send({ error: 'User not authenticated' });

    const offset = (page - 1) * limit;
    
    const matches = new Promise((resolve, reject) => {
      db.all(
        `
        SELECT 
          g.id,
          g.winner,
          g.player1_user_id,
          g.player2_user_id,
          g.score_p1,
          g.score_p2,
          g.status,
          g.per_match_stats_json,
          g.ended_at,
          u1.username AS player1_name,
          u2.username AS player2_name
        FROM game_results g
        LEFT JOIN users u1 ON g.player1_user_id = u1.id
        LEFT JOIN users u2 ON g.player2_user_id = u2.id
        WHERE g.player1_user_id = ? OR g.player2_user_id = ?
        ORDER BY g.id DESC
        LIMIT ? OFFSET ?
        `,
        [id, id, limit, offset],
        (err, rows) => {
          if (err) {
            console.error("Database error:", err);
            reply.code(500).send({ error: "Database error" });
            reject(err);
            return;
          }
          resolve(rows);
        }
      );
    });
    const matches_data = await matches;
    return reply.status(200).send({ matches : matches_data });
  });


  fastify.get('/stats/tournaments', { 
    preHandler: verifyToken,
    schema: getTournamentsSchema
  }, (req, reply) => {
    const authenticatedUserId = (req as any).user_infos?.id;
    if (!authenticatedUserId) {
      return reply.code(401).send({ error: 'User not authenticated' });
    }
    
    db.all('SELECT * FROM tournaments', [], (err, rows) => {
      if (err) { return reply.code(500).send({ error: 'db error' }); }
      
      const userTournaments = rows.filter((tournament: any) => {
          // Convert created_by to string for comparison
          if (String(tournament.created_by) === String(authenticatedUserId)) return true;
          try {
            const tournamentData = JSON.parse(tournament.data_json);
            if (tournamentData.players && Array.isArray(tournamentData.players)) {
              // Ensure both sides are strings for comparison
              const userInPlayers = tournamentData.players.includes(String(authenticatedUserId));
              return userInPlayers;
            }
          } catch (e) {
            console.error('Error parsing tournament data_json:', e);
          }
          return false;
        });
        
        const sanitizedTournaments = userTournaments.map((tournament: any) => {
          try {
            const tournamentData = JSON.parse(tournament.data_json);
            const isOwnTournament = String(tournament.created_by) === String(authenticatedUserId);
            
            // Convert result_winner to string to avoid schema validation issues
            let winner = tournament.result_winner;
            if (winner !== null && winner !== undefined) {
              winner = String(winner);
            }
            
            return {
              id: tournament.id,
              name: tournament.name,
              created_by: isOwnTournament ? Number(tournament.created_by) : 'other',
              starts_at: tournament.starts_at,
              status: tournament.status,
              result_winner: winner,
              result_runners_up: tournament.result_runners_up,
              result_completed_at: tournament.result_completed_at,
              player_count: tournamentData.players ? tournamentData.players.length : 0,
              user_participated: tournamentData.players ? tournamentData.players.includes(String(authenticatedUserId)) : false
            };
          } catch (e) {
            return {
              id: tournament.id,
              name: tournament.name,
              status: tournament.status,
              error: 'Failed to parse tournament data'
            };
          }
        });
        
        return reply.send(sanitizedTournaments);
      });
  });


  fastify.get('/stats/userRank', {
    preHandler: verifyToken,
    schema: getUserRankSchema
  }, (_req, reply) => {
    const userId = Number((_req.query as any).userId);
    db.all(`SELECT user_id,
            DENSE_RANK() OVER (ORDER BY total_wins DESC) AS rank
            FROM player_stats;`
          , (err, row) => {
      if (err) { return reply.code(500).send({ error: 'db error' }); }
      return reply.send(row);
    })
  });

  fastify.get('/stats/winloss', {
    preHandler: verifyToken,
    schema: getWinLossSchema
  }, (req, reply) => {
    const userId = Number((req.query as any).userId);
    if (!userId) return reply.code(400).send({ error: 'userId required' });

    db.get(`SELECT total_wins, total_matches FROM player_stats WHERE user_id = ?`,
            [userId], (err, row: { total_wins: number; total_matches: number }) => {
      if (err) { return reply.code(500).send({ error: 'db error' }); }
      if (row) {
        const totalLoss = row.total_matches - row.total_wins;
        return reply.send({ wins: row.total_wins, losses: totalLoss });
      }
      else {
        return reply.code(404).send({ error: 'User not found' });
      }
    })
  })

  // Get last 28 days activity - returns dates where user played at least one match
  fastify.get('/stats/last28', {
    preHandler: verifyToken,
    schema: getLast28DaysSchema
  }, (req, reply) => {
    const userId = Number((req.query as any).userId);
    if (!userId) return reply.code(400).send({ error: 'userId required' });
    
    // Calculate date 28 days ago
    const today = new Date();
    const days28Ago = new Date(today);
    days28Ago.setDate(today.getDate() - 27); // 27 days ago + today = 28 days
    const cutoffDate = days28Ago.toISOString().split('T')[0]; // YYYY-MM-DD format
    
    // Query for distinct dates where user played a match
    db.all(
      `SELECT DISTINCT DATE(ended_at) as play_date
       FROM game_results
       WHERE (player1_user_id = ? OR player2_user_id = ?)
       AND DATE(ended_at) >= ?
       ORDER BY play_date ASC`,
      [userId, userId, cutoffDate],
      (err, rows: any[]) => {
        if (err) {
          console.error('Error fetching last 28 days activity:', err);
          return reply.code(500).send({ error: 'db error' });
        }
        
        // Return array of dates where matches were played
        const playedDates = rows.map(row => row.play_date);
        return reply.send({ playedDates });
      }
    );
  });
}
