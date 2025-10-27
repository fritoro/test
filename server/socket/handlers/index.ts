import type { FastifyInstance } from "fastify";
import { registerConnectionHandlers } from "./connection.ts";
import { registerChatHandlers } from "./chat.ts";
import { registerMatchmakingHandlers } from "./matchmaking.ts";
import { registerInviteHandlers } from "./invites.ts";
import { registerGameHandlers } from "./game.ts";
import { registerFriendsInvitationHandlers } from "./friendsInvitation.ts";

export function composeSocketHandlers(app: FastifyInstance) {
  return (socket: any, context: any) => {
    registerConnectionHandlers(app, socket, context);
    registerChatHandlers(app, socket, context);
    registerMatchmakingHandlers(app, socket, context);
    registerInviteHandlers(app, socket, context);
    registerGameHandlers(app, socket, context);
    registerFriendsInvitationHandlers(app, socket, context);
  };
}
