import type { FastifyInstance } from 'fastify';
import { validateSocketData, SendInviteSchema, AcceptInviteSchema, DeclineInviteSchema } from '../validation';
import { activityManager } from '../../activityManager';
import { db } from '../../db/db';
import { roomManager } from '../../roomManager';
import type { SocketMaps } from './util';
import { z } from 'zod';

export function registerInviteHandlers(app: FastifyInstance, socket: any, maps: SocketMaps) {
  const { socketToUser, socketToRoom } = maps;

  socket.on('send_invite', async (selectedUser: any) => {
    try {
      const validatedPayload = validateSocketData(SendInviteSchema, selectedUser);
      const targetId = validatedPayload.id;
      const inviterId = socketToUser.get(socket.id);
      if (!inviterId) return socket.emit('error','Authentication error');
      const currentLock = activityManager.isUserLocked(inviterId);
      if (currentLock.reason === 'match') return socket.emit('error','Already in a match');
      if (activityManager.isUserBusyForInvite(inviterId)) return socket.emit('error','Already handling an invite or busy');
      if (!targetId || targetId === 'undefined' || targetId === 'null') return socket.emit('error','Invalid user selection');
      if (inviterId === targetId) return socket.emit('error','Cannot invite yourself');
      if (activityManager.isUserBusyForInvite(targetId)) return socket.emit('error','User is busy');
      
      // Check friendship status
      try {
        const friendship = await new Promise<any>((resolve, reject) => {
          db.get(
            `SELECT status FROM friendships 
             WHERE ((requester_id = ? AND receiver_id = ?) OR (requester_id = ? AND receiver_id = ?))
             AND status = 'accepted'`,
            [inviterId, targetId, targetId, inviterId],
            (err, row) => err ? reject(err) : resolve(row)
          );
        });
        
        if (!friendship) {
          return socket.emit('error', 'Can only invite friends to play');
        }
      } catch (e) {
        console.error('Friendship check error:', e);
        return socket.emit('error', 'Failed to verify friendship');
      }

      // Check if either user has blocked the other
      try {
        const blockCheck = await new Promise<any>((resolve, reject) => {
          db.get(
            `SELECT * FROM blocked_users 
             WHERE (blocker_user = ? AND blocked_user = ?) OR (blocker_user = ? AND blocked_user = ?)`,
            [inviterId, targetId, targetId, inviterId],
            (err, row) => err ? reject(err) : resolve(row)
          );
        });
        
        if (blockCheck) {
          return socket.emit('error', 'Cannot invite this user');
        }
      } catch (e) {
        console.error('Block check error:', e);
        return socket.emit('error', 'Failed to verify user status');
      }
      
      try {
        const inviterInfo = await new Promise<any>((resolve, reject) => { db.get('SELECT id, username, email, avatarurl FROM users WHERE id = ?', [inviterId], (err,row)=> err?reject(err):resolve(row)); });
        if (!inviterInfo) return socket.emit('error','User not found');
        const inviteId = `${inviterId}-${targetId}-${Date.now()}`;
        activityManager.setPendingInvite(inviterId, targetId, inviteId);
        const sockets = await app.io.in(targetId).fetchSockets();
        if (!sockets.length) { socket.emit('error','User not online'); activityManager.clearPendingInvite(inviterId, targetId); return; }
        for (const s of sockets) app.io.to(s.id).emit('receive_invite', { inviter: inviterInfo, inviterId, inviteId });
        app.io.to(inviterId).emit('invite_sent', { to: targetId, inviteId });
      } catch (e) {
        console.error('Send invite error:', e);
        socket.emit('error','Failed to send invite');
      }
    } catch {
      socket.emit('error', 'Invalid invite data');
    }
  });

  socket.on('accept_invite', async (payload: any) => {
    try {
      const validatedPayload = validateSocketData(AcceptInviteSchema, payload);
      const accepterId = socketToUser.get(socket.id);
      if (!accepterId) return socket.emit('error','Not authenticated');
      if (activityManager.isUserLocked(accepterId).reason === 'match') return socket.emit('error','Already in a match');
      const inviterSocketId = Array.from(socketToUser.entries()).find(([_, uid]) => uid === validatedPayload.inviterId)?.[0];
      if (!inviterSocketId) return socket.emit('error','Inviter not online');
      const inviterSocket = app.io.sockets.sockets.get(inviterSocketId);
      if (!inviterSocket) return socket.emit('error','Inviter socket missing');
      const inviterState: any = activityManager.getLockState(validatedPayload.inviterId);
      const accepterState: any = activityManager.getLockState(accepterId);
      if (!inviterState.pendingInviteId || inviterState.pendingInviteId !== accepterState.pendingInviteId) return socket.emit('error','No matching invite');
      
      // Clean up any stale local room mappings before creating remote game
      const inviterRoomId = socketToRoom.get(inviterSocketId);
      const accepterRoomId = socketToRoom.get(socket.id);
      
      if (inviterRoomId) {
        if (inviterRoomId.startsWith('local_')) {
          console.log(`Cleaning up inviter's local room: ${inviterRoomId}`);
          try { roomManager.deleteRoom(inviterRoomId); } catch {}
          try { inviterSocket.leave(inviterRoomId); } catch {}
          socketToRoom.delete(inviterSocketId);
        } else if (inviterRoomId.startsWith('remote_')) {
          // Check if remote room still exists and is active
          const rr: any = roomManager.getRemoteRoom(inviterRoomId);
          if (!rr || rr.state.gameOver) {
            // Room doesn't exist or game is over - clean up the mapping
            socketToRoom.delete(inviterSocketId);
            if (rr) {
              console.log(`Cleaning up completed remote room for inviter: ${inviterRoomId}`);
              try { roomManager.deleteRemoteRoom(inviterRoomId); } catch {}
            }
          } else {
            // Room exists and game is still active
            console.log('Accept invite failed: inviter already in active remote game');
            socket.emit('error', 'Inviter is already in a game');
            activityManager.clearPendingInvite(validatedPayload.inviterId, accepterId);
            return;
          }
        }
      }
      
      if (accepterRoomId) {
        if (accepterRoomId.startsWith('local_')) {
          console.log(`Cleaning up accepter's local room: ${accepterRoomId}`);
          try { roomManager.deleteRoom(accepterRoomId); } catch {}
          try { socket.leave(accepterRoomId); } catch {}
          socketToRoom.delete(socket.id);
        } else if (accepterRoomId.startsWith('remote_')) {
          // Check if remote room still exists and is active
          const rr: any = roomManager.getRemoteRoom(accepterRoomId);
          if (!rr || rr.state.gameOver) {
            // Room doesn't exist or game is over - clean up the mapping
            socketToRoom.delete(socket.id);
            if (rr) {
              console.log(`Cleaning up completed remote room for accepter: ${accepterRoomId}`);
              try { roomManager.deleteRemoteRoom(accepterRoomId); } catch {}
            }
          } else {
            // Room exists and game is still active
            console.log('Accept invite failed: accepter already in active remote game');
            socket.emit('error', 'Already in a game');
            activityManager.clearPendingInvite(validatedPayload.inviterId, accepterId);
            return;
          }
        }
      }
      
      try {
        const roomId = roomManager.createRemoteGameRoom(inviterSocket, socket, payload.inviterId, accepterId);
        socketToRoom.set(inviterSocketId, roomId);
        socketToRoom.set(socket.id, roomId);
        const [p1Name, p2Name] = await Promise.all([
          new Promise<string>((resolve)=> db.get('SELECT username FROM users WHERE id = ?', [payload.inviterId], (err:any,row:any)=> resolve(row?.username || String(payload.inviterId)))) ,
          new Promise<string>((resolve)=> db.get('SELECT username FROM users WHERE id = ?', [accepterId], (err:any,row:any)=> resolve(row?.username || String(accepterId))))
        ]);
        activityManager.clearPendingInvite(payload.inviterId, accepterId);
        activityManager.lockForMatch(payload.inviterId, accepterId);
        inviterSocket.emit('remote_room_joined', { roomId, playerId: 'p1', p1Name, p2Name, matchType: 'remote', p1Id: payload.inviterId, p2Id: accepterId });
        socket.emit('remote_room_joined', { roomId, playerId: 'p2', p1Name, p2Name, matchType: 'remote', p1Id: payload.inviterId, p2Id: accepterId });
        app.io.to(payload.inviterId).emit('invite_consumed', { by: accepterId, inviteId: inviterState.pendingInviteId });
        app.io.to(accepterId).emit('invite_consumed', { inviterId: payload.inviterId, inviteId: inviterState.pendingInviteId });
      } catch (error) {
        console.error('Failed to create game room:', error);
        socket.emit('error','Failed to create game');
        inviterSocket.emit('error','Failed to create game');
        activityManager.clearPendingInvite(payload.inviterId, accepterId);
      }
    } catch (error) {
      console.error('Accept invite error:', error);
      if (error instanceof z.ZodError) socket.emit('error', 'Invalid data format'); else socket.emit('error', 'Request failed');
    }
  });

  socket.on('decline_invite', (payload: { inviterId: string; inviteId?: string }) => {
    try {
      validateSocketData(DeclineInviteSchema, payload);
      const inviterSocketId = Array.from(socketToUser.entries()).find(([_, uid]) => uid === payload.inviterId)?.[0];
      if (inviterSocketId) app.io.sockets.sockets.get(inviterSocketId)?.emit('invite_declined', { declinerId: socketToUser.get(socket.id) });
      const declinerId = socketToUser.get(socket.id);
      if (declinerId) {
        const inviterState: any = activityManager.getLockState(payload.inviterId);
        const inviteId = inviterState?.pendingInviteId;
        activityManager.clearPendingInvite(payload.inviterId, declinerId);
        app.io.to(payload.inviterId).emit('invite_cleared', { inviteId });
        app.io.to(declinerId).emit('invite_cleared', { inviteId });
      }
    } catch (error) {
      if (error instanceof z.ZodError) socket.emit('error', 'Invalid data format'); else socket.emit('error', 'Request failed');
    }
  });

  socket.on('invite_dismiss', (payload: { inviterId: string; inviteId?: string }) => {
    try {
      validateSocketData(DeclineInviteSchema, payload);
      const dismisserId = socketToUser.get(socket.id);
      if (dismisserId) {
        const inviterState: any = activityManager.getLockState(payload.inviterId);
        const inviteId = inviterState?.pendingInviteId;
        activityManager.clearPendingInvite(payload.inviterId, dismisserId);
        app.io.to(dismisserId).emit('invite_cleared', { inviteId });
      }
    } catch (error) {
      if (error instanceof z.ZodError) socket.emit('error', 'Invalid data format'); else socket.emit('error', 'Request failed');
    }
  });
}
