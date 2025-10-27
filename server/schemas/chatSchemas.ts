import { FastifySchema } from "fastify";

export const getConversationSchema: FastifySchema = {
  params: {
    type: "object",
    required: ["userId"],
    properties: {
      userId: {
        type: "string",
        description: "ID of the user to get conversation with",
      },
    },
  },
  querystring: {
    type: "object",
    properties: {
      limit: {
        type: "string",
        default: "20",
        description: "Number of messages to retrieve (1-100)",
      },
      offset: {
        type: "string",
        default: "0",
        description: "Number of messages to skip",
      },
    },
  },
  response: {
    200: {
      type: "object",
      required: ["conversation"],
      properties: {
        conversation: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              sender_id: { type: "string" },
              receiver_id: { type: "string" },
              content: { type: "string" },
              avatarurl: { type: "string" },
              timestamp: { type: "string" },
              conversation_id: { type: "string" },
            },
          },
        },
      },
    },
    400: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
    401: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
};

export const addLastReadSchema: FastifySchema = {
  params: {
    type: "object",
    required: ["conversationId", "userId"],
    properties: {
      conversationId: {
        type: "string",
        description: "ID of the conversation",
      },
      userId: {
        type: "string",
        description: "ID of the user",
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        success: { type: "boolean" },
        message: { type: "string" },
      },
    },
    400: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
};

export const getChatUsersSchema: FastifySchema = {
  querystring: {
    type: "object",
    properties: {
      limit: {
        type: "string",
        default: "20",
        description: "Number of users to retrieve",
      },
      offset: {
        type: "string",
        default: "0",
        description: "Number of users to skip",
      },
    },
  },
  response: {
    200: {
      type: "object",
      required: ["users"],
      properties: {
        users: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              username: { type: "string" },
              status: { type: "string" },
              avatarurl: { type: "string" },
              last_seen: { type: "string" },
              conversation_id: { type: "string" },
              unread_count: { type: "string" },
              last_message_content: { type: "string" },
              last_message_sender_id: { type: "string" },
              is_blocked_by_me: { type: "boolean" },
            },
          },
        },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
};

export const getOnlineFriendsSchema: FastifySchema = {
  querystring: {
    type: "object",
    properties: {
      limit: {
        type: "string",
        default: "20",
        description: "Number of friends to retrieve",
      },
      offset: {
        type: "string",
        default: "0",
        description: "Number of friends to skip",
      },
    },
  },
  response: {
    200: {
      type: "object",
      required: ["onlineFriends"],
      properties: {
        onlineFriends: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              username: { type: "string" },
              avatarurl: { type: "string" },
              online_friends: { type: "number" },
            },
          },
        },
      },
    },
    400: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
};

export const isBlockedSchema: FastifySchema = {
  params: {
    type: "object",
    required: ["userId"],
    properties: {
      userId: {
        type: "string",
        description: "ID of the user to check block status",
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        blocked: { type: "boolean" },
        blockedBy: { type: "boolean" },
        canInteract: { type: "boolean" },
      },
    },
  },
};

export const searchChatUsersSchema: FastifySchema = {
  querystring: {
    type: "object",
    required: ["query"],
    properties: {
      query: {
        type: "string",
        maxLength: 50,
        description: "Search query for username",
      },
    },
  },
  response: {
    200: {
      type: "object",
      required: ["users"],
      properties: {
        users: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              username: { type: "string" },
              avatarurl: { type: "string" },
              status: { type: "string" },
              last_seen: { type: "string" },
              is_blocked_by_me: { type: "boolean" },
            },
          },
        },
      },
    },
  },
};



export const blockUserSchema: FastifySchema = {
  params: {
    type: "object",
    required: ["userId"],
    properties: {
      userId: {
        type: "string",
        description: "ID of the user to block",
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        success: { type: "boolean" },
      },
    },
    400: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
    401: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
};

export const unblockUserSchema: FastifySchema = {
  params: {
    type: "object",
    required: ["userId"],
    properties: {
      userId: {
        type: "string",
        description: "ID of the user to unblock",
      },
    },
  },
  response: {
    200: {
      type: "object",
      properties: {
        userId: { type: "number" },
      },
    },
    400: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
    401: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
    500: {
      type: "object",
      properties: {
        error: { type: "string" },
      },
    },
  },
};
