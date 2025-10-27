import type { FastifyInstance } from "fastify";
import { validateSocketData, SendMessageSchema } from "../validation";
import type { SocketMaps } from "./util";
import { FindById, updateUserStatus } from "server/models/Users";
import { createMessage } from "server/controllers/chat/messages";
import { User, emitDataSendMessage } from "../../lib/validations";
import {
  TwoIdsSchema,
  UserIdParamSchema,
  validateRequest,
  SendMessageBodySchema,
} from "server/validation/api";
import { selectBlock } from "server/models/chat/BlockedUsers";
import { z } from "zod";

const validateUserId = async (userId: string): Promise<User> => {
  const validationReasult = validateRequest(UserIdParamSchema, {
    id: userId,
  });

  if (validationReasult.success === false) {
    throw new Error(`Invalid user ID: ${validationReasult.error}`);
  }

  const user = await FindById(userId);
  if (!user) {
    throw new Error(`User not found: ${userId}`);
  }
  const formattedUser: User = {
    id: String(user.id),
    username: user.username,
    avatarurl: user.avatarurl,
    status: user.status,
    last_seen: user.last_seen,
  };
  return formattedUser;
};

// Schema for typing indicators
const TypingSchema = z.object({
  rid: z.union([z.string(), z.number()]).transform(String),
});

// Schema for send_message payload
const SendMessagePayloadSchema = z.object({
  content: z
    .string()
    .min(1, "Message content cannot be empty")
    .max(1000, "Message too long (max 1000 characters)")
    .trim(),
  receiver_id: z.union([z.string(), z.number()]).transform(String),
});

// Schema for block/unblock user
const BlockUserSchema = z.object({
  blockedId: z.union([z.string(), z.number()]).transform(String),
});

// Schema for user status updates
const UserStatusSchema = z.object({
  userId: z.union([z.string(), z.number()]).transform(String),
});

// Helper function to check authentication
const checkAuthentication = (socket: any): string | null => {
  const authenticatedUserId = (socket as any).userId;
  if (!authenticatedUserId) {
    return null;
  }
  return String(authenticatedUserId);
};

// Helper function to validate and check blocks
const validateAndCheckBlocks = async (
  authenticatedUserId: string,
  targetUserId: string,
  app: FastifyInstance
): Promise<boolean> => {
  // Validate target user exists
  const targetUser = await FindById(targetUserId);
  if (!targetUser) {
    throw new Error(`User not found: ${targetUserId}`);
  }

  // Check if users are blocked
  const isBlocked = await selectBlock(
    Number(authenticatedUserId),
    Number(targetUserId)
  );
  const isBlockedReverse = await selectBlock(
    Number(targetUserId),
    Number(authenticatedUserId)
  );

  return !!(isBlocked || isBlockedReverse);
};

export function registerChatHandlers(
  app: FastifyInstance,
  socket: any,
  maps: SocketMaps
) {
  socket.on("stop_typing", async (rid: string) => {
    // Check authentication
    const authenticatedUserId = checkAuthentication(socket);
    if (!authenticatedUserId) {
      socket.emit("error", "Authentication required");
      app.log.warn(`Unauthenticated stop_typing attempt`);
      return;
    }

    try {
      // Validate input
      const validation = validateRequest(TypingSchema, { rid });
      if (validation.success === false) {
        socket.emit("error", `Invalid data: ${validation.error}`);
        app.log.warn(`Invalid stop_typing data: ${validation.error}`);
        return;
      }

      const targetUserId = validation.data.rid;

      // Prevent sending stop typing to yourself
      if (authenticatedUserId === targetUserId) {
        socket.emit("error", "Cannot send typing indicator to yourself");
        return;
      }

      // Validate target user exists and check blocks
      const isBlocked = await validateAndCheckBlocks(
        authenticatedUserId,
        targetUserId,
        app
      );

      if (isBlocked) {
        // Silently fail - don't reveal block status
        return;
      }

      app.io.to(targetUserId).emit("stop_typing", authenticatedUserId);
    } catch (error: any) {
      socket.emit("error", "Failed to send stop typing indicator");
      app.log.error(`Error in stop_typing: ${error.message}`);
    }
  });

  socket.on("istyping", async (rid: string) => {
    // Check authentication
    const authenticatedUserId = checkAuthentication(socket);
    if (!authenticatedUserId) {
      socket.emit("error", "Authentication required");
      app.log.warn(`Unauthenticated istyping attempt`);
      return;
    }

    try {
      // Validate input
      const validation = validateRequest(TypingSchema, { rid });
      if (validation.success === false) {
        socket.emit("error", `Invalid data: ${validation.error}`);
        app.log.warn(`Invalid istyping data: ${validation.error}`);
        return;
      }

      const targetUserId = validation.data.rid;

      // Prevent sending typing indicator to yourself
      if (authenticatedUserId === targetUserId) {
        socket.emit("error", "Cannot send typing indicator to yourself");
        return;
      }

      // Validate target user exists and check blocks
      const isBlocked = await validateAndCheckBlocks(
        authenticatedUserId,
        targetUserId,
        app
      );

      if (isBlocked) {
        // Silently fail - don't reveal block status
        return;
      }

      app.io.to(targetUserId).emit("typing", authenticatedUserId);
    } catch (error: any) {
      socket.emit("error", "Failed to send typing indicator");
      app.log.error(`Error in istyping: ${error.message}`);
    }
  });

  socket.on(
    "send_message",
    async (payload: { content: string; receiver_id: string }) => {
      // Check authentication
      const authenticatedUserId = checkAuthentication(socket);
      if (!authenticatedUserId) {
        socket.emit("error", "Authentication required");
        app.log.warn(`Unauthenticated send_message attempt`);
        return;
      }

      try {
        // Validate payload structure
        const validation = validateRequest(SendMessagePayloadSchema, payload);
        if (validation.success === false) {
          socket.emit("error", `Invalid message data: ${validation.error}`);
          app.log.warn(`Invalid send_message data: ${validation.error}`);
          return;
        }

        const { content, receiver_id: receiverId } = validation.data;

        // Prevent sending messages to yourself
        if (authenticatedUserId === receiverId) {
          socket.emit("error", "Cannot send messages to yourself");
          return;
        }

        // Validate receiver exists and check blocks
        const isBlocked = await validateAndCheckBlocks(
          authenticatedUserId,
          receiverId,
          app
        );

        if (isBlocked) {
          socket.emit("error", "Cannot send message - user is blocked");
          return;
        }

        // Create the message
        const newMessage = await createMessage({
          sender_id: authenticatedUserId,
          receiver_id: receiverId,
          content: content,
        });

        const receiver = await FindById(receiverId);
        if (!receiver) {
          throw new Error(`Receiver user not found: ${receiverId}`);
        }

        const sender = await FindById(authenticatedUserId);
        if (!sender) {
          throw new Error(`Sender user not found: ${authenticatedUserId}`);
        }

        const senderUser: User = {
          id: authenticatedUserId,
          username: sender.username,
          avatarurl: sender.avatarurl,
          status: sender.status,
          last_seen: sender.last_seen,
        };

        const emitData: emitDataSendMessage = {
          newMessage,
          senderUser,
        };

        // Emit to both sender and receiver
        app.io.to(authenticatedUserId).emit("receive_message", emitData);
        app.io.to(receiverId).emit("receive_message", emitData);

        // Immediately refresh chat users for both sender and receiver
        // This ensures the conversation appears in their chat list right away
        app.io.to(authenticatedUserId).emit("refresh_chat_users");
        app.io.to(receiverId).emit("refresh_chat_users");
      } catch (e: any) {
        socket.emit("error", "Failed to send message");
        app.log.error(`Error handling send_message: ${e.message}`);
        return;
      }
    }
  );

  socket.on("block_user", async (blockedId: string) => {
    // Check authentication
    const authenticatedUserId = checkAuthentication(socket);
    if (!authenticatedUserId) {
      socket.emit("error", "Authentication required");
      app.log.warn(`Unauthenticated block_user attempt`);
      return;
    }

    try {
      // Validate input
      const validation = validateRequest(BlockUserSchema, { blockedId });
      if (validation.success === false) {
        socket.emit("error", `Invalid data: ${validation.error}`);
        app.log.warn(`Invalid block_user data: ${validation.error}`);
        return;
      }

      const targetBlockedId = validation.data.blockedId;

      // Prevent blocking yourself
      if (authenticatedUserId === targetBlockedId) {
        socket.emit("error", "Cannot block yourself");
        return;
      }

      // Validate the blocked user exists
      await validateUserId(targetBlockedId);

      // Get blocker user info
      const blockerUser = await FindById(authenticatedUserId);
      if (!blockerUser) {
        throw new Error(`Blocker user not found: ${authenticatedUserId}`);
      }

      const emitData = {
        userId: authenticatedUserId,
        blockedId: targetBlockedId,
        blockerUser,
      };

      // Emit to both users
      app.io.to(targetBlockedId).emit("user_blocked", emitData);
      app.io.to(authenticatedUserId).emit("user_blocked", emitData);

      app.log.info(
        `User ${authenticatedUserId} blocked user ${targetBlockedId}`
      );
    } catch (error: any) {
      socket.emit("error", "Failed to block user");
      app.log.error(`Error in block_user: ${error.message}`);
    }
  });

  socket.on("unblock_user", async (unblockedId: string) => {
    // Check authentication
    const authenticatedUserId = checkAuthentication(socket);
    if (!authenticatedUserId) {
      socket.emit("error", "Authentication required");
      app.log.warn(`Unauthenticated unblock_user attempt`);
      return;
    }

    try {
      // Validate input
      const validation = validateRequest(BlockUserSchema, {
        blockedId: unblockedId,
      });
      if (validation.success === false) {
        socket.emit("error", `Invalid data: ${validation.error}`);
        app.log.warn(`Invalid unblock_user data: ${validation.error}`);
        return;
      }

      const targetUnblockedId = validation.data.blockedId;

      // Prevent unblocking yourself
      if (authenticatedUserId === targetUnblockedId) {
        socket.emit("error", "Cannot unblock yourself");
        return;
      }

      // Validate the unblocked user exists
      await validateUserId(targetUnblockedId);

      // Get blocker user info
      const blockerUser = await FindById(authenticatedUserId);
      if (!blockerUser) {
        throw new Error(`Blocker user not found: ${authenticatedUserId}`);
      }

      const emitData = {
        userId: authenticatedUserId,
        unblockedId: targetUnblockedId,
        blockerUser,
      };

      // Emit to both users
      app.io.to(targetUnblockedId).emit("user_unblocked", emitData);
      app.io.to(authenticatedUserId).emit("user_unblocked", emitData);

      app.log.info(
        `User ${authenticatedUserId} unblocked user ${targetUnblockedId}`
      );
    } catch (error: any) {
      socket.emit("error", "Failed to unblock user");
      app.log.error(`Error in unblock_user: ${error.message}`);
    }
  });

  socket.on("user_offline", async (userId: string) => {
    // Check authentication
    const authenticatedUserId = checkAuthentication(socket);
    if (!authenticatedUserId) {
      socket.emit("error", "Authentication required");
      app.log.warn(`Unauthenticated user_offline attempt`);
      return;
    }

    try {
      // Validate input
      const validation = validateRequest(UserStatusSchema, { userId });
      if (validation.success === false) {
        socket.emit("error", `Invalid data: ${validation.error}`);
        app.log.warn(`Invalid user_offline data: ${validation.error}`);
        return;
      }

      const targetUserId = validation.data.userId;

      // CRITICAL: Only allow users to set their own status
      if (authenticatedUserId !== targetUserId) {
        socket.emit("error", "Cannot change other users status");
        app.log.warn(
          `User ${authenticatedUserId} attempted to set user ${targetUserId} offline`
        );
        return;
      }

      // Validate user exists
      await validateUserId(targetUserId);

      // Update status
      await updateUserStatus(targetUserId, "offline");

      // Broadcast refresh to all chat users
      app.io.emit("refresh_chat_users");

      app.log.info(`User ${targetUserId} set to offline`);
    } catch (error: any) {
      socket.emit("error", "Failed to set user offline");
      app.log.error(`Error in user_offline: ${error.message}`);
    }
  });

  socket.on("user_online", async (userId: string) => {
    // Check authentication
    const authenticatedUserId = checkAuthentication(socket);
    if (!authenticatedUserId) {
      socket.emit("error", "Authentication required");
      app.log.warn(`Unauthenticated user_online attempt`);
      return;
    }

    try {
      // Validate input
      const validation = validateRequest(UserStatusSchema, { userId });
      if (validation.success === false) {
        socket.emit("error", `Invalid data: ${validation.error}`);
        app.log.warn(`Invalid user_online data: ${validation.error}`);
        return;
      }

      const targetUserId = validation.data.userId;

      // CRITICAL: Only allow users to set their own status
      if (authenticatedUserId !== targetUserId) {
        socket.emit("error", "Cannot change other users status");
        app.log.warn(
          `User ${authenticatedUserId} attempted to set user ${targetUserId} online`
        );
        return;
      }

      // Validate user exists
      await validateUserId(targetUserId);

      // Update status
      await updateUserStatus(targetUserId, "online");

      // Broadcast refresh to all chat users
      app.io.emit("refresh_chat_users");

      app.log.info(`User ${targetUserId} set to online`);
    } catch (error: any) {
      socket.emit("error", "Failed to set user online");
      app.log.error(`Error in user_online: ${error.message}`);
    }
  });

  socket.on("refresh_chat_users", async (userId: string) => {
    // Check authentication
    const authenticatedUserId = checkAuthentication(socket);
    if (!authenticatedUserId) {
      socket.emit("error", "Authentication required");
      app.log.warn(`Unauthenticated refresh_chat_users attempt`);
      return;
    }

    try {
      // Validate input
      const validation = validateRequest(UserStatusSchema, { userId });
      if (validation.success === false) {
        socket.emit("error", `Invalid data: ${validation.error}`);
        app.log.warn(`Invalid refresh_chat_users data: ${validation.error}`);
        return;
      }

      const targetUserId = validation.data.userId;

      // CRITICAL: Only allow users to refresh their own chat
      if (authenticatedUserId !== targetUserId) {
        socket.emit("error", "Cannot refresh chat for other users");
        app.log.warn(
          `User ${authenticatedUserId} attempted to refresh chat for user ${targetUserId}`
        );
        return;
      }

      // Validate user exists
      const user = await validateUserId(targetUserId);

      // Emit refresh only to the requesting user
      app.io.to(targetUserId).emit("refresh_chat_users");

      app.log.info(`Chat users refreshed for user ${targetUserId}`);
    } catch (error: any) {
      socket.emit("error", "Failed to refresh chat users");
      app.log.error(`Error in refresh_chat_users: ${error.message}`);
    }
  });
}
