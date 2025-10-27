import type { FastifyInstance } from "fastify";
import { validateSocketData, MatchmakingJoinSchema } from "../validation";
import { activityManager } from "../../activityManager";
import { roomManager } from "../../roomManager";
import type { SocketMaps } from "./util";
import { db } from "../../db/db";

export function registerMatchmakingHandlers(
  app: FastifyInstance,
  socket: any,
  maps: SocketMaps
) {
  const { socketToUser, socketToRoom, matchmakingQueue } = maps;

  const getUsername = (userId: string) =>
    new Promise<string>((resolve) => {
      db.get(
        "SELECT username FROM users WHERE id = ?",
        [userId],
        (err: any, row: any) => resolve(row?.username || userId)
      );
    });

  socket.on("matchmaking_join", async (payload: any) => {
    try {
      const validatedPayload = validateSocketData(
        MatchmakingJoinSchema,
        payload
      );
      const userId = socketToUser.get(socket.id);
      if (!userId) return socket.emit("matchmaking_error", "Not authenticated");
      const lockState = activityManager.isUserLocked(userId);
      if (lockState.locked)
        return socket.emit("matchmaking_status", { status: "preparing" });
      // If user is mapped to a local room, clean it up so they can queue
      const existingRoomId = socketToRoom.get(socket.id);
      if (existingRoomId) {
        if (existingRoomId.startsWith("local_")) {
          try {
            roomManager.deleteRoom(existingRoomId);
          } catch {}
          try {
            socket.leave(existingRoomId);
          } catch {}
          socketToRoom.delete(socket.id);
        } else if (existingRoomId.startsWith("remote_")) {
          // If remote room mapping is stale (room missing), clear it; otherwise, re-emit join to drive navigation
          const rr: any = roomManager.getRemoteRoom(existingRoomId);
          if (!rr) {
            socketToRoom.delete(socket.id);
          }
        } else {
          // Unknown mapping category, be safe and block
          return socket.emit("matchmaking_error", "Already in a room");
        }
      }
      if (!matchmakingQueue.includes(socket.id)) {
        matchmakingQueue.push(socket.id);
        socket.emit("matchmaking_status", { status: "queued" });
        const timeout = setTimeout(() => {
          const idx = matchmakingQueue.indexOf(socket.id);
          if (idx !== -1) {
            matchmakingQueue.splice(idx, 1);
            socket.emit("matchmaking_timeout");
          }
        }, 30000);
        // @ts-ignore
        socket.data = socket.data || {};
        socket.data.mmTimeout = timeout;
      }
      while (matchmakingQueue.length >= 2) {
        const s1Id = matchmakingQueue.shift()!;
        const s2Id = matchmakingQueue.shift()!;
        const s1 = app.io.sockets.sockets.get(s1Id);
        const s2 = app.io.sockets.sockets.get(s2Id);
        if (!s1 || !s2) {
          if (s1 && !matchmakingQueue.includes(s1.id))
            matchmakingQueue.unshift(s1.id);
          if (s2 && !matchmakingQueue.includes(s2.id))
            matchmakingQueue.unshift(s2.id);
          break;
        }
        if (s1?.data?.mmTimeout) clearTimeout(s1.data.mmTimeout);
        if (s2?.data?.mmTimeout) clearTimeout(s2.data.mmTimeout);
        const p1Id = socketToUser.get(s1.id)!;
        const p2Id = socketToUser.get(s2.id)!;
        if (p1Id === p2Id) {
          if (!matchmakingQueue.includes(s2.id))
            matchmakingQueue.unshift(s2.id);
          continue;
        }
        try {
          const [p1Name, p2Name] = await Promise.all([
            getUsername(p1Id),
            getUsername(p2Id),
          ]);
          const roomId = roomManager.createRemoteGameRoom(
            s1,
            s2,
            p1Id,
            p2Id,
            undefined,
            { matchType: "matchmaking" }
          );
          socketToRoom.set(s1.id, roomId);
          socketToRoom.set(s2.id, roomId);
          activityManager.lockForMatch(p1Id, p2Id);
          s1.emit("remote_room_joined", {
            roomId,
            playerId: "p1",
            matchType: "matchmaking",
            p1Name,
            p2Name,
            p1Id,
            p2Id,
          });
          s2.emit("remote_room_joined", {
            roomId,
            playerId: "p2",
            matchType: "matchmaking",
            p1Name,
            p2Name,
            p1Id,
            p2Id,
          });
        } catch (e) {
          s1.emit("matchmaking_error", "Failed");
          s2.emit("matchmaking_error", "Failed");
        }
      }
    } catch {
      socket.emit("matchmaking_error", "Invalid matchmaking data");
    }
  });

  socket.on("matchmaking_leave", () => {
    const idx = matchmakingQueue.indexOf(socket.id);
    if (idx !== -1) matchmakingQueue.splice(idx, 1);
    // @ts-ignore
    if (socket.data?.mmTimeout) {
      clearTimeout(socket.data.mmTimeout);
      socket.data.mmTimeout = undefined;
    }
    socket.emit("matchmaking_status", { status: "left" });
  });
}
