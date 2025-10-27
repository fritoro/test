import type { FastifyInstance } from "fastify";
import { authorizeCli, revokeCli } from "../controllers/cli/cliAuth";
import { verifyCliToken } from "../middleware/cliMiddleware";
import { cliStart, cliMove, cliStatus } from "../controllers/cli/cliGameActions";
import { verifyToken } from "../middleware/verifyToken";
import { authorizeCliSchema, cliMoveSchema } from "../schemas/cliSchemas";

export async function CliAuthRoutes(app: FastifyInstance) {
  app.post<{ Body: { socketId: string; }}>("/authorize", { preHandler: verifyToken, schema: authorizeCliSchema }, authorizeCli);
  app.post("/revoke", { preHandler: verifyToken }, revokeCli);
}

export async function CliRoutes(app: FastifyInstance) {
  app.post("/start", { preHandler: verifyCliToken }, cliStart);
  app.post<{ Body: { direction: "up" | "down" } }>("/move", { preHandler: verifyCliToken, schema: cliMoveSchema }, cliMove);
  app.get("/status", { preHandler: verifyCliToken }, cliStatus);

}
