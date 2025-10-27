import { FastifyRequest, FastifyReply } from "fastify";
import { selectChatUsers } from "server/models/Users";
import { PaginationQuerySchema, validateRequest } from "server/validation/api";

interface GetChatUsersRequest extends FastifyRequest {
  query: {
    limit?: string;
    offset?: string;
  };
}

export const getChatUsers = async (
  request: GetChatUsersRequest,
  reply: FastifyReply
) => {
  const authenticatedUserId = request.user_infos?.id;

  const paginationObject = {
    userId: authenticatedUserId,
    limit: request.query.limit,
    offset: request.query.offset,
  };

  const validationResult = validateRequest(
    PaginationQuerySchema,
    paginationObject
  );

  if (validationResult.success === false) {
    return reply.status(400).send({
      error: validationResult.error,
    });
  }
  try {
    const chatUsers = await selectChatUsers(
      validationResult.data.userId,
      validationResult.data.limit,
      validationResult.data.offset
    );
    const users = chatUsers.map((user) => ({
      id: String(user.id),
      username: user.username,
      avatarurl: user.avatarurl,
      status: user.status,
      last_seen: user.last_seen,
      conversation_id: String(user.conversation_id),
      unread_count: String(user.unread_count),
      last_message_content: user.last_message_content,
      last_message_sender_id: String(user.last_message_sender_id),
      is_blocked_by_me: !!user.is_blocked_by_me,
    }));
    return reply.status(200).send({ users });
  } catch (error) {
    return reply.status(500).send({ error });
  }
};
