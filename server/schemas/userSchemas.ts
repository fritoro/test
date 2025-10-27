import { Type, Static } from '@sinclair/typebox';

/**
 * User Routes Schema Validation
 * Provides Fastify schema validation for all user-related endpoints
 */

// Common schemas
const IdParam = Type.Object({
  id: Type.String({ description: 'User ID' })
});

const ErrorResponse = Type.Object({
  error: Type.String()
});

// GET /api/users/user/:id
export const getUserByIdSchema = {
  params: IdParam,
  response: {
    200: Type.Object({
      id: Type.Number(),
      username: Type.String(),
      alias: Type.Optional(Type.String()),
      email: Type.String(),
      created_at: Type.Optional(Type.String()),
      // Add other user fields as needed
    }, { additionalProperties: true }),
    400: ErrorResponse,
    401: ErrorResponse,
    403: ErrorResponse,
    404: ErrorResponse,
    500: ErrorResponse,
  }
};

// GET /api/users
export const getUsersSchema = {
  response: {
    200: Type.Object({
      users: Type.Array(Type.Object({
        id: Type.Number(),
        username: Type.String(),
        alias: Type.Union([Type.String(), Type.Null()]),
        avatarurl: Type.Optional(Type.Union([Type.String(), Type.Null()])),
        status: Type.Optional(Type.String()),
        inMatch: Type.Optional(Type.Boolean()),
        inTournament: Type.Optional(Type.Boolean()),
      }, { additionalProperties: true }))
    }),
    400: ErrorResponse,
    401: ErrorResponse,
    500: ErrorResponse,
  }
};

// POST /api/users/user/Newalias/:id
export const newAliasSchema = {
  params: IdParam,
  body: Type.Object({
    alias: Type.String({ minLength: 1, maxLength: 10, description: 'User alias (1-10 characters)' })
  }),
  response: {
    201: Type.Object({
      message: Type.String(),
      alias: Type.String(),
    }),
    400: ErrorResponse,
    401: ErrorResponse,
    403: ErrorResponse,
    500: ErrorResponse,
  }
};

// GET /api/users/user/settings/:id
export const getUserSettingsSchema = {
  params: IdParam,
  response: {
    200: Type.Object({
      id: Type.Number(),
      theme: Type.Optional(Type.String()),
      language: Type.Optional(Type.String()),
      // Add other settings fields
    }),
    400: ErrorResponse,
    401: ErrorResponse,
    403: ErrorResponse,
    404: ErrorResponse,
    500: ErrorResponse,
  }
};

// PUT /api/users/user/settings/:id/theme
export const updateRemoteThemeSchema = {
  params: IdParam,
  body: Type.Object({
    themeId: Type.String({ minLength: 1, maxLength: 50 })
  }),
  response: {
    200: Type.Object({
      message: Type.String(),
      themeId: Type.String(),
    }),
    400: ErrorResponse,
    401: ErrorResponse,
    403: ErrorResponse,
    500: ErrorResponse,
  }
};

// POST /api/users/user/freindRequests/:id
export const newFriendRequestSchema = {
  params: IdParam,
  body: Type.Object({
    recvId: Type.String({ 
      pattern: '^[0-9]+$',
      description: 'Receiver user ID for friend request'
    })
  }),
  response: {
    200: Type.Object({
      success: Type.Boolean(),
      message: Type.Optional(Type.String()),
      friendships: Type.Optional(Type.Object({
        id: Type.Number(),
        requester_id: Type.Number(),
        receiver_id: Type.Number(),
        status: Type.String(),
      }))
    }),
    400: ErrorResponse,
    401: ErrorResponse,
    403: ErrorResponse,
    404: ErrorResponse,
    500: ErrorResponse,
  }
};

// DELETE /api/users/user/freindRequests/:id
export const removeFriendRequestSchema = {
  params: IdParam,
  body: Type.Object({
    otherId: Type.String({ 
      pattern: '^[0-9]+$',
      description: 'Other user ID to remove friend request'
    })
  }),
  response: {
    200: Type.Object({
      success: Type.Boolean(),
      message: Type.Optional(Type.String()),
    }),
    400: ErrorResponse,
    401: ErrorResponse,
    403: ErrorResponse,
    404: ErrorResponse,
    500: ErrorResponse,
  }
};

// GET /api/users/user/freindRequests/:id
export const getFriendRequestsSchema = {
  params: IdParam,
  response: {
    200: Type.Object({
      friends: Type.Array(Type.Object({
        id: Type.Number(),
        requester_id: Type.Number(),
        receiver_id: Type.Number(),
        status: Type.String(),
        seen: Type.Number(),
        username: Type.Optional(Type.String()),
        avatarurl: Type.Optional(Type.String()),
      }, { additionalProperties: true }))
    }),
    400: ErrorResponse,
    401: ErrorResponse,
    403: ErrorResponse,
    500: ErrorResponse,
  }
};

// GET /api/users/user/search
export const searchUsersSchema = {
  querystring: Type.Object({
    q: Type.String({ minLength: 1, maxLength: 100 }),
    limit: Type.Optional(Type.Number({ minimum: 1, maximum: 100 }))
  }),
  response: {
    200: Type.Array(Type.Object({
      id: Type.Number(),
      username: Type.String(),
      alias: Type.Optional(Type.String()),
      avatarurl: Type.Optional(Type.String()),
      status: Type.Optional(Type.String()),
      friendship_status: Type.Optional(Type.String()),
      requester_id: Type.Optional(Type.Number()),
      receiver_id: Type.Optional(Type.Number()),
    })),
    400: ErrorResponse,
    401: ErrorResponse,
    500: ErrorResponse,
  }
};

// POST /api/users/user/Newbio/:id
export const newBioSchema = {
  params: IdParam,
  body: Type.Object({
    bio: Type.String({ 
      minLength: 1, 
      maxLength: 90,
      description: 'User bio (1-90 characters)'
    })
  }),
  response: {
    201: Type.Object({
      message: Type.String(),
      bio: Type.String(),
    }),
    400: ErrorResponse,
    401: ErrorResponse,
    403: ErrorResponse,
    500: ErrorResponse,
  }
};

// POST /api/users/user/changeLang/:id
export const changeLangSchema = {
  params: IdParam,
  body: Type.Object({
    lang: Type.Union([
      Type.Literal('en'),
      Type.Literal('fr'),
      Type.Literal('it')
    ], {
      description: 'Language code (en, fr, it)'
    })
  }),
  response: {
    201: Type.Object({
      message: Type.String(),
      lang: Type.String(),
    }),
    400: ErrorResponse,
    401: ErrorResponse,
    403: ErrorResponse,
    500: ErrorResponse,
  }
};

// POST /api/users/user/acceptFriend/:id
export const acceptFriendSchema = {
  params: IdParam,
  body: Type.Object({
    otherId: Type.String({ 
      pattern: '^[0-9]+$',
      description: 'Other user ID to accept friend request from'
    })
  }),
  response: {
    200: Type.Object({
      success: Type.Boolean(),
      message: Type.Optional(Type.String()),
    }),
    400: ErrorResponse,
    401: ErrorResponse,
    403: ErrorResponse,
    404: ErrorResponse,
    500: ErrorResponse,
  }
};

// POST /api/users/user/ChangeAvatar/:id
export const changeAvatarSchema = {
  params: IdParam,
  response: {
    200: Type.Object({
      success: Type.Boolean(),
      message: Type.Optional(Type.String()),
      avatarUrl: Type.Optional(Type.String()),
    }),
    400: ErrorResponse,
    401: ErrorResponse,
    403: ErrorResponse,
    500: ErrorResponse,
  }
};

// POST /api/users/user/newpass/:id
export const newPasswordSchema = {
  params: IdParam,
  body: Type.Object({
    pass: Type.String({ 
      minLength: 5,
      description: 'New password (minimum 5 characters)'
    })
  }),
  response: {
    201: Type.Object({
      message: Type.String(),
    }),
    400: ErrorResponse,
    401: ErrorResponse,
    403: ErrorResponse,
    500: ErrorResponse,
  }
};

// POST /api/users/user/checkpass/:id
export const checkPasswordSchema = {
  params: IdParam,
  body: Type.Object({
    pass: Type.String({ 
      minLength: 1,
      description: 'Password to verify'
    })
  }),
  response: {
    200: Type.Object({
      match: Type.Boolean(),
      message: Type.Optional(Type.String()),
    }),
    400: ErrorResponse,
    401: ErrorResponse,
    403: ErrorResponse,
    404: ErrorResponse,
    500: ErrorResponse,
  }
};

// GET /api/users/user/checkFriendship/:id
export const checkFriendshipSchema = {
  params: IdParam,
  response: {
    200: Type.Object({
      status: Type.String(),
      friendship: Type.Optional(Type.Object({
        id: Type.Number(),
        status: Type.String(),
        created_at: Type.Optional(Type.String()),
      }))
    }),
    400: ErrorResponse,
    404: ErrorResponse,
    500: ErrorResponse,
  }
};
