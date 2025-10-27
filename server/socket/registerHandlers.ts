import type { FastifyInstance } from 'fastify';
import { activityManager } from '../activityManager';
import { tournamentManager } from '../tournamentManager';
import { TournamentCreateSchema, TournamentJoinSchema, TournamentLeaveSchema, TournamentInviteResponseSchema, TournamentDebugSchema, validateSocketData } from './validation';
import { z } from 'zod';
import { composeSocketHandlers } from './handlers';
import { createSocketMaps } from './handlers/util';

// Shared per-process structures (scoped inside registration for isolation if needed)
export function registerSocketHandlers(app: FastifyInstance) {
  const maps = createSocketMaps();
  // Initialize centralized ActivityManager
  activityManager.initialize(app.io);
  const useHandlers = composeSocketHandlers(app);

  app.io.on('connection', (socket) => {
    console.log('🔌 New socket connection:', socket.id);
    useHandlers(socket, maps);
    
    
   

    // }
    // Deprecated explicit logout: no-op retained for backward compatibility
    socket.on('logout', async (_userId) => {});

    // Tournament events that stay here (they interact with manager directly)

    // Tournament events
    socket.on('tournament_list', () => { socket.emit('tournament_list', tournamentManager.listAvailable()); try { socket.emit('tournament_completed_list', tournamentManager.listCompleted()); } catch {} });
    
    socket.on('tournament_create', (p: { name: string; startsInMinutes: number }) => {
      try {
        validateSocketData(TournamentCreateSchema, p);
        
        const userId = maps.socketToUser.get(socket.id);
        if (!userId) return socket.emit('tournament_error','Not authenticated');
        if (activityManager.isUserLocked(userId).locked) return socket.emit('tournament_error','User locked by activity');
        try { const t = tournamentManager.create(p.name, userId, socket, p.startsInMinutes); socket.emit('tournament_created', t); } catch (e) { socket.emit('tournament_error', (e as Error).message || 'Create failed'); }
      } catch (error) {
        if (error instanceof z.ZodError) {
          socket.emit('error', 'Invalid data format');
        } else {
          socket.emit('error', 'Request failed');
        }
      }
    });
    socket.on('tournament_join', (p: { id: string }) => {
      try {
        validateSocketData(TournamentJoinSchema, p);
        
        const userId = maps.socketToUser.get(socket.id);
        if (!userId) return socket.emit('tournament_error','Not authenticated');
        if (activityManager.isUserLocked(userId).locked) return socket.emit('tournament_error','User locked by activity');
        try { const t = tournamentManager.join(p.id, userId, socket); socket.emit('tournament_joined', t); } catch (e) { socket.emit('tournament_error', (e as Error).message); }
      } catch (error) {
        if (error instanceof z.ZodError) {
          socket.emit('error', 'Invalid data format');
        } else {
          socket.emit('error', 'Request failed');
        }
      }
    });
    socket.on('tournament_leave', (p: { id: string }) => {
      try {
        validateSocketData(TournamentLeaveSchema, p);
        
        const userId = maps.socketToUser.get(socket.id); if (!userId) return socket.emit('tournament_error','Not authenticated');
        try {
          const t = tournamentManager.leaveByUser(p.id, userId);
          // Redundant safety: unlock if no longer active anywhere
          if (!tournamentManager.isUserActive(userId)) activityManager.setTournamentLock(userId, false);
          socket.emit('tournament_left', t);
        } catch (e) { socket.emit('tournament_error', (e as Error).message); }
      } catch (error) {
        if (error instanceof z.ZodError) {
          socket.emit('error', 'Invalid data format');
        } else {
          socket.emit('error', 'Request failed');
        }
      }
    });
    socket.on('tournament_match_invite_response', (p: { tournamentId: string; matchKey: 'semi1'|'semi2'|'final'; response: 'accept'|'decline' }) => {
      try {
        validateSocketData(TournamentInviteResponseSchema, p);
        
        const userId = maps.socketToUser.get(socket.id); if (!userId) return; try { tournamentManager.respondToMatchInvite(app.io, p.tournamentId, p.matchKey, userId, p.response); } catch {}
      } catch (error) {
        if (error instanceof z.ZodError) {
          socket.emit('error', 'Invalid data format');
        } else {
          socket.emit('error', 'Request failed');
        }
      }
    });
  });
}
