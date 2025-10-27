import type { FastifyInstance } from 'fastify';
import { validateSocketData, JoinGameSchema, LeaveGameSchema, JoinRemoteRoomSchema } from '../validation';
import { roomManager } from '../../roomManager';
import { activityManager } from '../../activityManager';
import type { SocketMaps } from './util';
import { z } from 'zod';

export function registerGameHandlers(app: FastifyInstance, socket: any, maps: SocketMaps) {
  const { socketToUser, socketToRoom } = maps;

  socket.on('join_game', (payload: { settings?: any; userId?: string; clientRoomId?: string }) => {
    try {
      validateSocketData(JoinGameSchema, payload);
      const existingRoomId = socketToRoom.get(socket.id);
      if (existingRoomId && existingRoomId.startsWith('local_')) {
        roomManager.deleteRoom(existingRoomId);
        socket.leave(existingRoomId);
        socketToRoom.delete(socket.id);
      }
      const settingsPayload = payload?.settings;
      let settings: any = typeof settingsPayload === 'string' ? JSON.parse(settingsPayload) : settingsPayload;
      if (!settings) return socket.emit('error','Invalid game settings');
      roomManager.createLocalRoom(socket, settings).then(roomId => {
        socketToRoom.set(socket.id, roomId);
        socket.emit('room_joined', { roomId });
      }).catch(() => socket.emit('error','Failed to create game room'));
    } catch (error) {
      if (error instanceof z.ZodError) socket.emit('error', 'Invalid data format'); else socket.emit('error','Failed to create game room');
    }
  });

  socket.on('leave_game', (payload?: { roomId?: string }) => {
    try {
      validateSocketData(LeaveGameSchema, payload);
      const mappedRoomId = socketToRoom.get(socket.id);
      const targetRoomId = payload?.roomId || mappedRoomId; if (!targetRoomId) return;
      try {
        if (targetRoomId.startsWith('remote_')) {
          const remoteRoom = roomManager.getRemoteRoom(targetRoomId);
          if (remoteRoom) { remoteRoom.onPlayerExit?.(socket.id); setTimeout(()=> roomManager.deleteRemoteRoom(targetRoomId), 1200); }
          else roomManager.deleteRemoteRoom(targetRoomId);
        } else { roomManager.deleteRoom(targetRoomId); }
      } finally {
        socket.leave(targetRoomId);
        if (mappedRoomId === targetRoomId) socketToRoom.delete(socket.id);
        const userId = socketToUser.get(socket.id); if (userId) activityManager.unlockUser(userId);
      }
    } catch (error) {
      if (error instanceof z.ZodError) socket.emit('error', 'Invalid data format'); else socket.emit('error', 'Request failed');
    }
  });

  socket.on('join_remote_room', (p: { roomId: string; playerId: 'p1'|'p2' }) => {
    try {
      validateSocketData(JoinRemoteRoomSchema, p);
      // Use authenticated userId from socket middleware, fallback to map
      const userId = (socket as any).userId || socketToUser.get(socket.id);
      if (!userId) return socket.emit('remote_room_error','Not authenticated');
      const existingRoomId = socketToRoom.get(socket.id);
      if (existingRoomId && existingRoomId.startsWith('remote_') && existingRoomId !== p.roomId) {
        return socket.emit('remote_room_error','Already in another remote game');
      }
      const room = roomManager.getRemoteRoom(p.roomId);
      if (!room) return socket.emit('remote_room_error','Room not found');
      const roomP1Id = (room as any).getPlayer1UserId?.() || (room as any).player1UserId;
      const roomP2Id = (room as any).getPlayer2UserId?.() || (room as any).player2UserId;
      const userIdStr = String(userId);
      if (p.playerId === 'p1' && String(roomP1Id) !== userIdStr) return socket.emit('remote_room_error','Not authorized for this position');
      if (p.playerId === 'p2' && String(roomP2Id) !== userIdStr) return socket.emit('remote_room_error','Not authorized for this position');
      const userSockets = Array.from(socketToUser.entries()).filter(([_, uId]) => uId === userId).map(([socketId]) => socketId);
      const otherSocketsInRoom = userSockets.filter(sId => { const roomId = socketToRoom.get(sId); return sId !== socket.id && roomId === p.roomId; });
      if (otherSocketsInRoom.length > 0) return socket.emit('remote_room_error', 'Game room is already in use from another connection.');
      try {
        if (p.playerId === 'p1') { (room as any).player1 = socket; } else { (room as any).player2 = socket; }
        socketToRoom.set(socket.id, p.roomId);
        socket.join(p.roomId);
        socket.emit('remote_room_joined_success');
        try { const state = (room as any).state; socket.emit('remote_game_state', state); } catch {}
      } catch {
        socket.emit('remote_room_error','Failed to join remote room');
      }
    } catch (error) {
      if (error instanceof z.ZodError) socket.emit('error', 'Invalid data format'); else socket.emit('error', 'Request failed');
    }
  });
}
