import { FastifyRequest, FastifyReply } from "fastify";
import { selectOnlineFriends } from "server/models/Friendships";
import {
  PaginationQuerySchema,
  validateRequest,
  type PaginationQuery,
} from "../validation/api";

interface GetOnlineFriendsRequest extends FastifyRequest {
  query: {
    limit?: string;
    offset?: string;
  };
}

export const getOnlineFriends = async (
  request: GetOnlineFriendsRequest,
  reply: FastifyReply
) => {

  const objectToValidate = {
    userId: request.user_infos?.id,
    limit: request.query.limit,
    offset: request.query.offset,
  };
  const validationResult = validateRequest(
    PaginationQuerySchema,
    objectToValidate
  );

  if (validationResult.success === false) {
    return reply.status(400).send({
      error: "Invalid query parameters",
      message: validationResult.error,
    });
  }

  const { userId, limit, offset } = validationResult.data;

  try {
    const friends = await selectOnlineFriends(String(userId), limit, offset);

    const onlineFriends = friends.map((friend) => ({
      id: String(friend.id),
      username: friend.username,
      avatarurl: friend.avatarurl,
      online_friends: friend.online_friends,
    }));

    return reply.status(200).send({ onlineFriends });
  } catch (error) {
    return reply.status(500).send({
      error: "Internal server error",
      message: "Failed to fetch online friends. Please try again later.",
    });
  }
};
