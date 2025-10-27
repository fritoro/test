import type { FastifyInstance } from "fastify";
import { AuthRoutes } from "../routes/auth";
import { RefreshRoutes } from "../routes/refreshToken";
import { UserRoutes } from "../routes/users";
import { ChatRoutes } from "../routes/chat";
import { CliAuthRoutes, CliRoutes } from "../routes/cli";
import { systemRoutes } from "../routes/system";
import twofaRoutes from "../routes/twofa";

export default async function apiPlugin(fastify: FastifyInstance) {
  // Sub-route groups under /api
  await fastify.register(AuthRoutes, { prefix: "/auth" });
  await fastify.register(RefreshRoutes, { prefix: "/token" });
  await fastify.register(UserRoutes, { prefix: "/users" });
  await fastify.register(ChatRoutes, { prefix: "/chat" });
  await fastify.register(CliAuthRoutes, { prefix: "/authcli" });
  await fastify.register(CliRoutes, { prefix: "/cli" });
  await fastify.register(systemRoutes, { prefix: "/system" }); // includes ping and stats
  await fastify.register(twofaRoutes, { prefix: "/2fa" });
}
