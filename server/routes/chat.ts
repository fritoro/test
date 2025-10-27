import type { FastifyInstance } from "fastify";
import { getChatUsers } from "../controllers/chat/chatUsers.ts";
import { getOnlineFriends } from "../controllers/friends.ts";
import { verifyToken } from "server/middleware/verifyToken.ts";
import {
  getConversation,
  addLastRead,
} from "../controllers/chat/messages.ts";
import {
  blockUser,
  isBlocked,
  unblockUser,
  getBlockedUsers,
} from "../controllers/chat/blocks.ts";
import { searchChatUsers } from "server/controllers/users.ts";
import {
  getConversationSchema,
  addLastReadSchema,
  getChatUsersSchema,
  getOnlineFriendsSchema,
  isBlockedSchema,
  searchChatUsersSchema,
  blockUserSchema,
  unblockUserSchema,
} from "../schemas/chatSchemas.ts";

export async function ChatRoutes(fastify: FastifyInstance) {

  fastify.get<{
    Params: { userId: string };
    Querystring: { limit?: string; offset?: string };
  }>(
    "/messages/conversation/:userId",
    { preHandler: verifyToken, schema: getConversationSchema },
    getConversation
  );

  fastify.post<{ Params: { conversationId: string; userId: string } }>(
    "/messages/unreadCount/:conversationId/:userId",
    { preHandler: verifyToken, schema: addLastReadSchema },
    addLastRead
  );

  fastify.get(
    "/users/chatUsers",
    { preHandler: verifyToken, schema: getChatUsersSchema },
    getChatUsers
  );

  fastify.get(
    "/users/friends",
    { preHandler: verifyToken, schema: getOnlineFriendsSchema },
    getOnlineFriends
  );

  fastify.get<{ Params: { userId: string } }>(
    "/users/block/:userId",
    { preHandler: verifyToken, schema: isBlockedSchema },
    isBlocked
  );

  //// schema for this route
  fastify.get("/users/blocked", { preHandler: verifyToken }, getBlockedUsers);

  fastify.get<{ Querystring: { query: string } }>(
    "/users/searchChatUsers",
    { preHandler: verifyToken, schema: searchChatUsersSchema },
    searchChatUsers
  );

  fastify.post<{ Params: { userId: string } }>(
    "/users/block/:userId",
    { preHandler: verifyToken, schema: blockUserSchema },
    blockUser
  );

  fastify.post<{ Params: { userId: string } }>(
    "/users/unblock/:userId",
    { preHandler: verifyToken, schema: unblockUserSchema },
    unblockUser
  );
}
