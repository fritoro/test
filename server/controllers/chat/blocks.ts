import { FastifyReply, FastifyRequest } from "fastify";
import {
  deleteBlock,
  insertBlock,
  selectBlock,
  selectBlockedUsers,
} from "server/models/chat/BlockedUsers";
import { CheckFriendshipStatus, removeFriendship } from "server/models/Friendships";
import { FindById } from "server/models/Users";
import {
  TwoIdsSchema,
  UserIdParamSchema,
  validateRequest,
} from "server/validation/api";

interface BlockUserRequest extends FastifyRequest {
  params: {
    userId: string;
    blockUserId: string;
  };
}

interface IsBlockedReverseRequest extends FastifyRequest {
  params: {
    userId: string;
  };
}

export const blockUser = async (
  request: FastifyRequest<{ Params: { userId: string } }>,
  reply: FastifyReply
) => {
  const { userId } = request.params;
  const authenticatedUserId = request.user_infos?.id;

  if (!userId) {
    return reply.status(400).send({ error: "Missing user ID" });
  }

  if (String(authenticatedUserId) === String(userId)) {
    return reply.status(400).send({ error: "You cannot block yourself" });
  }

  const validateIds = {
    id1: authenticatedUserId,
    id2: userId,
  };
  const validationResult = validateRequest(TwoIdsSchema, validateIds);
  if (validationResult.success === false) {
    return reply.status(400).send({
      error: validationResult.error,
    });
  }

  try {
    const userToBlock = await FindById(String(validationResult.data.id2));
    if (!userToBlock) {
      return reply.status(404).send({ error: "This user doesn't exist" });
    }

    const friendship = await CheckFriendshipStatus(
      String(validationResult.data.id1),
      String(validationResult.data.id2)
    );

    if (!friendship) {
      return reply.status(400).send({ 
        error: "You must be friends with this user to block them" 
      });
    }

    if (friendship.status !== "accepted") {
      return reply.status(400).send({ 
        error: "Friendship must be accepted to block this user" 
      });
    }

    const existingBlock = await selectBlock(
      validationResult.data.id1,
      validationResult.data.id2
    );
    
    if (existingBlock) {
      return reply.status(400).send({ error: "User is already blocked" });
    }

    const reverseBlock = await selectBlock(
      validationResult.data.id2,
      validationResult.data.id1
    );

    if (reverseBlock) {
      return reply.status(400).send({ 
        error: "Cannot block this user at this time" 
      });
    }

    await insertBlock(validationResult.data.id1, validationResult.data.id2);

    return reply.status(200).send({ success: true });

  } catch (error) {
    return reply.status(500).send({ error });
  }
};




export const unblockUser = async (
  request: FastifyRequest<{ Params: { userId: string } }>,
  reply: FastifyReply
) => {
  const { userId } = request.params;
  const authenticatedUserId = request.user_infos?.id;

  if (!userId) {
    return reply.status(400).send({ error: "Missing user ID" });
  }

  if (String(authenticatedUserId) === String(userId)) {
    return reply.status(400).send({ error: "You cannot unblock yourself" });
  }

  const validateIds = {
    id1: authenticatedUserId,
    id2: userId,
  };
  const validationResult = validateRequest(TwoIdsSchema, validateIds);
  if (validationResult.success === false) {
    return reply.status(400).send({
      error: validationResult.error,
    });
  }

  const blockUser = await FindById(String(validationResult.data.id2));

  if (!blockUser) {
    return reply.status(404).send({ error: "This user doesn't exist" });
  }

  const friendship = await CheckFriendshipStatus(
    String(validationResult.data.id1),
    String(validationResult.data.id2)
  );

  if (!friendship) {
    return reply.status(400).send({ 
      error: "You must be friends with this user to unblock them" 
    });
  }

  if (friendship.status !== "accepted") {
    return reply.status(400).send({ 
      error: "Friendship must be accepted to unblock this user" 
    });
  }

  const existingBlock = await selectBlock(
    validationResult.data.id1,
    validationResult.data.id2
  );

  if (!existingBlock) {
    return reply.status(400).send({ error: "User is not blocked" });
  }

  if (existingBlock.blocker_user !== validationResult.data.id1) {
    return reply.status(403).send({ 
      error: "You can only unblock users that you have blocked" 
    });
  }

  try {
    await deleteBlock(validationResult.data.id1, validationResult.data.id2);
  } catch (error) {
    return reply.status(500).send({ error });
  }

  return reply.status(200).send({ success: true });
};

export const isBlocked = async (
  request: FastifyRequest<{
    Params: { userId: string };
  }>,
  reply: FastifyReply
) => {
  const { userId } = request.params;
  const authenticatedUserId = request.user_infos?.id;

  if (!userId) {
    return reply.status(400).send({ error: "Missing user ID" });
  }

  if (String(authenticatedUserId) === String(userId)) {
    return reply
      .status(400)
      .send({ error: "You cannot check block status for yourself" });
  }

  const validateIds = {
    id1: authenticatedUserId,
    id2: userId,
  };
  const validationResult = validateRequest(TwoIdsSchema, validateIds);
  if (validationResult.success === false) {
    return reply.status(400).send({
      error: validationResult.error,
    });
  }

  try {
    const userToCheck = await FindById(String(validationResult.data.id2));
    if (!userToCheck) {
      return reply.status(404).send({ error: "This user doesn't exist" });
    }

    // Check if authenticated user has blocked the other user
    const hasBlockedUser = await selectBlock(
      validationResult.data.id1,
      validationResult.data.id2
    );

    // Check if the other user has blocked the authenticated user
    const isBlockedByUser = await selectBlock(
      validationResult.data.id2,
      validationResult.data.id1
    );

    return reply.status(200).send({ 
      blocked: !!hasBlockedUser,
      blockedBy: !!isBlockedByUser,
      canInteract: !hasBlockedUser && !isBlockedByUser
    });

  } catch (error) {
    return reply.status(500).send({ error: "Failed to check block status" });
  }
};

export const getBlockedUsers = async (
  request: FastifyRequest,
  reply: FastifyReply
) => {
  const authenticatedUserId = request.user_infos?.id;

  if (!authenticatedUserId) {
    return reply.status(401).send({ error: "Unauthorized" });
  }

  try {
    const blockedUsers = await selectBlockedUsers(Number(authenticatedUserId));

    const formattedUsers = blockedUsers.map((user) => ({
      id: String(user.id),
      username: user.username,
      avatarurl: user.avatarurl,
      blocked_at: user.blocked_at,
    }));

    return reply.status(200).send({ blockedUsers: formattedUsers });
  } catch (error) {
    console.error("Error fetching blocked users:", error);
    return reply.status(500).send({ error: "Failed to fetch blocked users" });
  }
};
