import type { FastifyInstance } from "fastify";
import { db } from "../../db/db";
import { activityManager } from "../../activityManager";
import { tournamentManager } from "../../tournamentManager";
import type { SocketMaps } from "./util";
import { updateUserStatus } from "server/models/Users";

export function registerConnectionHandlers(
  app: FastifyInstance,
  socket: any,
  maps: SocketMaps
) {
  const { socketToUser, userConnectionCounts, userInitialized, onlineUsers } =
    maps;
  socket.on(
    "join",
    async (rawUserId: string, callback?: (response: any) => void) => {
      const authenticatedUserId = (socket as any).userId;
      const providedUserId = String(rawUserId);
      if (authenticatedUserId !== providedUserId) {
        socket.emit("error", "Cannot join as another user");
        if (callback)
          callback({ success: false, error: "Cannot join as another user" });
        return;
      }
      const userId = authenticatedUserId;
      socket.join(userId);
      socketToUser.set(socket.id, userId);
      try {
        tournamentManager.updatePlayerSocket(userId, socket.id);
      } catch {}
      const prevCount = userConnectionCounts.get(userId) || 0;
      userConnectionCounts.set(userId, prevCount + 1);
      if (!userInitialized.has(userId)) {
        try {
          activityManager.resetLocksForUser(userId);
        } catch {}
        userInitialized.add(userId);
      }
      if (prevCount === 0) {
        if (!onlineUsers.includes(userId)) onlineUsers.push(userId);
        try {
          await updateUserStatus(userId, "online");
        } catch (error) {
          app.log.error(
            `Failed to update user ${userId} status to online: ${error}`
          );
        }
        // Broadcast to ALL connected clients that this user is now online
        app.io.emit("user_online", userId);
        app.io.emit("refresh_chat_users");
      }
      const lock = activityManager.isUserLocked(userId);
      if (lock.locked) {
        socket.emit("user_locked", {
          reason: lock.reason,
          inMatch: lock.reason === "match",
        });
      }
      if (callback) callback({ success: true, userId });
    }
  );

  socket.on("disconnect", async () => {
    const userId = maps.socketToUser.get(socket.id);
    if (userId) {
      const prev = userConnectionCounts.get(userId) || 1;
      const next = Math.max(0, prev - 1);
      userConnectionCounts.set(userId, next);
      if (next === 0) {
        try {
          await updateUserStatus(userId, "offline");
          const idx = onlineUsers.indexOf(userId);
          if (idx !== -1) onlineUsers.splice(idx, 1);

          // Broadcast with userId so clients know who went offline
          app.io.emit("user_offline", userId);
          app.io.emit("refresh_chat_users");
        } catch (e) {
          app.log.error(`Failed to update user ${userId} to offline: ${e}`);
        }
      }
      socketToUser.delete(socket.id);
    }
    const roomId = maps.socketToRoom.get(socket.id);
    if (roomId) {
      try {
        const { roomManager } = await import("../../roomManager");
        if (roomId.startsWith("remote_")) roomManager.deleteRemoteRoom(roomId);
        else roomManager.deleteRoom(roomId);
      } finally {
        maps.socketToRoom.delete(socket.id);
      }
    }
    try {
      tournamentManager.leaveAllBySocket(socket.id);
    } catch {}
    if (maps.socketToUser.get(socket.id)) {
      const uid = maps.socketToUser.get(socket.id)!;
      activityManager.unlockUser(uid);
    }
  });
}
