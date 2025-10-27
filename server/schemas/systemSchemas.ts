import { Type } from '@sinclair/typebox';

/**
 * System Routes Schema Validation
 * Provides Fastify schema validation for all system/stats endpoints
 */

const ErrorResponse = Type.Object({
  error: Type.String()
});

// GET /api/system/ping
export const pingSchema = {
  response: {
    200: Type.Object({
      message: Type.String(),
      timestamp: Type.String()
    })
  }
};

// GET /api/system/stats/player
export const getPlayerStatsSchema = {
  response: {
    200: Type.Array(Type.Object({
      user_id: Type.Number(),
      total_matches: Type.Number(),
      total_wins: Type.Number(),
      total_points: Type.Number(),
      total_rallies: Type.Number(),
      total_rally_exchanges: Type.Number(),
      longest_rally: Type.Number(),
      total_duration_ms: Type.Number(),
      longest_win_streak: Type.Number(),
      current_win_streak: Type.Number(),
      daily_stats: Type.Optional(Type.String()),
    })),
    401: ErrorResponse,
    500: ErrorResponse,
  }
};

// GET /api/system/stats/player/daily7
export const getDaily7StatsSchema = {
  querystring: Type.Object({
    userId: Type.String({ pattern: '^[0-9]+$' })
  }),
  response: {
    200: Type.Record(
      Type.String(), // date key
      Type.Object({
        rallies: Type.Number(),
        wins: Type.Number()
      })
    ),
    400: ErrorResponse,
    401: ErrorResponse,
    500: ErrorResponse,
  }
};

// GET /api/system/stats/matches
export const getMatchStatsSchema = {
  response: {
    200: Type.Array(Type.Object({
      id: Type.Number(),
      room_id: Type.String(),
      winner: Type.String(),
      player1_user_id: Type.Union([Type.Number(), Type.Null()]),
      player2_user_id: Type.Union([Type.Number(), Type.Null()]),
      score_p1: Type.Number(),
      score_p2: Type.Number(),
      match_type: Type.String(),
      status: Type.String(),
      ended_at: Type.String(),
      settings_json: Type.String(),
      per_match_stats_json: Type.Union([Type.String(), Type.Null()]),
    })),
    401: ErrorResponse,
    500: ErrorResponse,
  }
};

// GET /api/system/stats/tournaments
export const getTournamentsSchema = {
  response: {
    200: Type.Array(Type.Object({
      id: Type.String(),
      name: Type.String(),
      created_by: Type.Union([Type.Number(), Type.Literal('other')]),
      starts_at: Type.Optional(Type.String()),
      status: Type.String(),
      result_winner: Type.Optional(Type.String()),
      result_runners_up: Type.Optional(Type.String()),
      result_completed_at: Type.Optional(Type.String()),
      player_count: Type.Optional(Type.Number()),
      user_participated: Type.Optional(Type.Boolean()),
      error: Type.Optional(Type.String()),
    })),
    401: ErrorResponse,
    500: ErrorResponse,
  }
};

// GET /api/system/stats/last28
export const getLast28DaysSchema = {
  querystring: Type.Object({
    userId: Type.String({ pattern: '^[0-9]+$' })
  }),
  response: {
    200: Type.Object({
      playedDates: Type.Array(Type.String())
    }),
    400: ErrorResponse,
    401: ErrorResponse,
    500: ErrorResponse,
  }
};

// GET /api/system/stats/playerId/
export const getPlayerStatsByIdSchema = {
  querystring: Type.Object({
    userId: Type.String({ pattern: '^[0-9]+$', description: 'User ID' })
  }),
  response: {
    200: Type.Object({
      user_id: Type.Number(),
      total_matches: Type.Number(),
      total_wins: Type.Number(),
      total_points: Type.Number(),
      total_rallies: Type.Number(),
      total_rally_exchanges: Type.Number(),
      longest_rally: Type.Number(),
      total_duration_ms: Type.Number(),
      longest_win_streak: Type.Number(),
      current_win_streak: Type.Number(),
      daily_stats: Type.Optional(Type.String()),
    }),
    400: ErrorResponse,
    401: ErrorResponse,
    404: ErrorResponse,
    500: ErrorResponse,
  }
};

// GET /api/system/stats/matches_count/all/
export const getMatchesCountSchema = {
  querystring: Type.Object({
    id: Type.String({ pattern: '^[0-9]+$', description: 'User ID' })
  }),
  response: {
    200: Type.Object({
      total_matches: Type.Number()
    }),
    400: ErrorResponse,
    401: ErrorResponse,
    500: ErrorResponse,
  }
};

// GET /api/system/stats/matches/
export const getUserMatchesSchema = {
  querystring: Type.Object({
    page: Type.Optional(Type.Number({ minimum: 1 })),
    limit: Type.Optional(Type.Number({ minimum: 1, maximum: 100 })),
    id: Type.String({ pattern: '^[0-9]+$', description: 'User ID' })
  }),
  response: {
    200: Type.Object({
      matches: Type.Array(Type.Object({
        id: Type.Number(),
        winner: Type.String(),
        player1_user_id: Type.Number(),
        player2_user_id: Type.Number(),
        score_p1: Type.Number(),
        score_p2: Type.Number(),
        status: Type.String(),
        per_match_stats_json: Type.Optional(Type.String()),
        ended_at: Type.String(),
        player1_name: Type.String(),
        player2_name: Type.String(),
      }))
    }),
    401: ErrorResponse,
    500: ErrorResponse,
  }
};

// GET /api/system/stats/userRank
export const getUserRankSchema = {
  querystring: Type.Object({
    userId: Type.String({ pattern: '^[0-9]+$', description: 'User ID' })
  }),
  response: {
    200: Type.Array(Type.Object({
      user_id: Type.Number(),
      rank: Type.Number()
    })),
    400: ErrorResponse,
    401: ErrorResponse,
    500: ErrorResponse,
  }
};

// GET /api/system/stats/winloss
export const getWinLossSchema = {
  querystring: Type.Object({
    userId: Type.String({ pattern: '^[0-9]+$', description: 'User ID' })
  }),
  response: {
    200: Type.Object({
      wins: Type.Number(),
      losses: Type.Number()
    }),
    400: ErrorResponse,
    401: ErrorResponse,
    404: ErrorResponse,
    500: ErrorResponse,
  }
};
