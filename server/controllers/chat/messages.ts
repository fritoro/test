import { FastifyRequest, FastifyReply } from "fastify";
import { insertMessage } from "../../models/chat/Message";
import {
  insertConversationParticipant,
  insertLastRead,
  selectOneConversationParticipant,
} from "../../models/chat/ConversationParticipants";

import {
  insertConversation,
  selectOneConversation,
} from "../../models/chat/Conversation";
import { FindById } from "../../models/Users";
import {
  PaginationQuerySchema,
  SendMessageBodySchema,
  TwoIdsSchema,
  validateRequest,
} from "server/validation/api";
import { Conversation } from "../../lib/validations/chat";

interface SaveMessageParams {
  sender_id: string;
  receiver_id: string;
  content: string;
}

interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  avatarurl: string;
  timestamp: string;
  conversation_id: string;
}

export async function createMessage(
  params: SaveMessageParams
): Promise<Conversation> {
  const validationResult = validateRequest(SendMessageBodySchema, params);

  if (validationResult.success === false) {
    throw new Error(`Invalid message data: ${validationResult.error}`);
  }
  try {
    const existingConversation = await selectOneConversationParticipant(
      validationResult.data.sender_id,
      validationResult.data.receiver_id
    );

    let conversationId: number;

    if (!existingConversation) {
      const conversationResult = await insertConversation();
      conversationId = conversationResult.id;
      await insertConversationParticipant(
        conversationId,
        validationResult.data.sender_id,
        validationResult.data.receiver_id
      );
    } else {
      conversationId = existingConversation.conversation_id;
    }
    const timestamp = new Date().toISOString();
    const messageResult = await insertMessage(
      validationResult.data.sender_id,
      validationResult.data.receiver_id,
      validationResult.data.content,
      conversationId
    );
    const senderUser = await FindById(String(validationResult.data.sender_id));
    const newMessage: Message = {
      id: String(messageResult.lastID),
      sender_id: String(validationResult.data.sender_id),
      receiver_id: String(validationResult.data.receiver_id),
      content: validationResult.data.content,
      avatarurl: senderUser.avatarurl,
      timestamp,
      conversation_id: String(conversationId),
    };

    return newMessage;
  } catch (err: any) {
    throw err;
  }
}

export const getConversation = async (
  request: FastifyRequest<{
    Params: { userId: string };
    Querystring: { limit?: string; offset?: string };
  }>,
  reply: FastifyReply
) => {
  const { userId } = request.params;
  const authenticatedUserId = request.user_infos?.id;

  const validatedPagination = validateRequest(PaginationQuerySchema, {
    userId,
    limit: request.query.limit,
    offset: request.query.offset,
  });
  if (validatedPagination.success === false) {
    return reply.status(400).send({
      error: validatedPagination.error,
    });
  }
  if (authenticatedUserId === userId) {
    return reply
      .status(400)
      .send({ error: "Cannot retrieve conversation with yourself!" });
  }

  try {
    const existingUser = await FindById(
      String(validatedPagination.data.userId)
    );
    if (!existingUser) {
      return reply.status(404).send({ error: "User not found!" });
    }

    const messages = await selectOneConversation(
      Number(authenticatedUserId),
      validatedPagination.data.userId,
      validatedPagination.data.limit,
      validatedPagination.data.offset
    );

    const formattedMessages = messages.map((msg) => ({
      id: String(msg.id),
      sender_id: String(msg.sender_id),
      receiver_id: String(msg.receiver_id),
      content: msg.content,
      avatarurl: msg.avatarurl,
      timestamp: msg.timestamp,
      conversation_id: String(msg.conversation_id),
    }));

    return reply.status(200).send({ conversation: formattedMessages });
  } catch (error) {
    reply.status(500).send({ error });
  }
};

export const addLastRead = async (
  request: FastifyRequest<{
    Params: { conversationId: string; userId: string };
  }>,
  reply: FastifyReply
) => {
  const authenticatedUserId = request.user_infos?.id;
  const validationResult = validateRequest(TwoIdsSchema, {
    id1: request.params.conversationId,
    id2: request.params.userId,
  });

  if (validationResult.success === false) {
    return reply.status(400).send({ error: validationResult.error });
  }

  if (authenticatedUserId === String(validationResult.data.id2)) {
    return reply.status(403).send({ error: "Forbidden!" });
  }

  try {
    const existingUser = await FindById(String(validationResult.data.id2));
    if (!existingUser) {
      return reply.status(404).send({ error: "User not found!" });
    }
    const conversationId = validationResult.data.id1;
    const userId = validationResult.data.id2;
    await insertLastRead(conversationId, userId);
  } catch (err: any) {
    throw err;
  }
};
