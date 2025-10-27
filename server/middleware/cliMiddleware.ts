import type {
  FastifyRequest,
  FastifyReply,
  HookHandlerDoneFunction,
} from "fastify";
import { cliTokenStore } from "../controllers/cli/cliTokenStore";
import { getIO } from "../lib/io";

declare module "fastify" {
  interface FastifyRequest {
    cliUserId?: string;
    cliSocketId?: string;
  }
}

export function verifyCliToken(
  req: FastifyRequest,
  reply: FastifyReply,
  done: HookHandlerDoneFunction
) {
  const header = req.headers.authorization || req.headers.Authorization;
  if (!header || typeof header !== "string" || !header.startsWith("Bearer ")) {
    reply.status(401).send({ message: "Login error" });
    return;
  }
  const token = header.split(" ")[1];
  const rec = cliTokenStore.validate(token);
  if (!rec) {
    reply.status(401).send({ message: "Invalide token" });
    return;
  }

  // Validate socket still connected
  try {
    const io = getIO();
    if (!io?.sockets?.sockets?.get(rec.socketId)) {
      cliTokenStore.revoke(rec.userId);
      reply.status(401).send({ message: "Login error" });
      return;
    }
  } catch (error) {
    console.error("Error accessing Socket.IO instance:", error);
    reply.status(500).send({ message: "Server error" });
    return;
  }
  req.cliUserId = rec.userId;
  req.cliSocketId = rec.socketId;
  done();
}
