import type { FastifyRequest, FastifyReply } from "fastify";
import { activityManager } from "../../activityManager";
import { roomManager } from "../../roomManager";
import { getIO } from "../../lib/io";

// Helper to find remote room & side for a user
function findRemote(userId: string) {
  const res = roomManager.findRemoteRoomByUserId?.(userId);
  return res; // { room, side }
}

export const cliStart = async (req: FastifyRequest, reply: FastifyReply) => {
  const userId = req.cliUserId!;
  const lock = activityManager.isUserLocked(userId);
  if (lock.reason === "match")
    return reply.send({ message: "Already in game" });
  if (lock.reason === "tournament")
    return reply.send({ message: "Locked in tournament" });
  try {
    const io = getIO();
    const socket = io?.sockets?.sockets?.get(req.cliSocketId!);
    if (!socket)
      return reply.status(500).send({ message: "Socket unavailable" });
    socket.emit("matchmaking_join");
    // Optionally instruct client navigation
    socket.emit("cli_navigate", { path: "/matchmaking" });
  } catch (error) {
    console.error("Error accessing Socket.IO instance:", error);
    return reply.status(500).send({ message: "Server error" });
  }
  reply.send({ message: "matchmaking", timeout: 30 });
};

export const cliMove = async (
  req: FastifyRequest<{ Body: { direction: "up" | "down" } }>,
  reply: FastifyReply
) => {
  const userId = req.cliUserId!;
  const remote = findRemote(userId);
  if (!remote) return reply.send({ message: "Not in remote game" });
  const { room, side } = remote;
  const dir = req.body?.direction;
  if (dir !== "up" && dir !== "down")
    return reply.status(200).send({ message: "Direction required" });
  const pos = room.movePaddleBySide?.(side, dir);
  if (!pos) return reply.status(500).send({ message: "Move failed" });
  if (room.state.gameStarted && !room.state.gameOver) {
    return reply.send({ message: "ok", position: pos });
  } else {
    return reply.send({ message: "Not in remote game" });
  }
};

export const cliStatus = async (req: FastifyRequest, reply: FastifyReply) => {
  const userId = req.cliUserId!;
  const remote = findRemote(userId);
  if (!remote) return reply.send({ message: "Not in remote game" });
  const { room, side } = remote;
  const s: any = room.state;
  reply.send({
    roomId: room.id,
    message: "ok",
    you: side,
    score: s.score,
    paddles: s.paddles,
    gameStarted: s.gameStarted,
    gameOver: s.gameOver,
    endReason: s.endReason,
  });
};
