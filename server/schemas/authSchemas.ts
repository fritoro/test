import { Type } from '@sinclair/typebox';

/**
 * Auth Routes Schema Validation
 * Provides Fastify schema validation for authentication endpoints
 */

const ErrorResponse = Type.Object({
  error: Type.Optional(Type.String()),
  message: Type.Optional(Type.String())
});

// POST /api/auth/signin
export const signinSchema = {
  body: Type.Object({
    username: Type.String({ 
      minLength: 3, 
      maxLength: 10,
      description: 'Username (3-10 characters)'
    }),
    password: Type.String({ 
      minLength: 5,
      description: 'Password (minimum 5 characters)'
    })
  }),
  response: {
    200: Type.Union([
      // Normal login response
      Type.Object({
        user: Type.Object({
          id: Type.Number(),
          username: Type.String(),
          email: Type.String(),
          alias: Type.Union([Type.String(), Type.Null()]),
          avatarurl: Type.Optional(Type.Union([Type.String(), Type.Null()])),
          status: Type.String(),
          bio: Type.Optional(Type.String()),
          language: Type.Optional(Type.String()),
        }, { additionalProperties: true }),
        accessToken: Type.String(),
        session: Type.Object({
          refreshToken: Type.String()
        })
      }),
      // 2FA required response
      Type.Object({
        requires2FA: Type.Boolean(),
        method: Type.Number(),
        userId: Type.Number(),
        message: Type.String()
      })
    ]),
    400: ErrorResponse,
    401: ErrorResponse,
    500: ErrorResponse,
  }
};

// POST /api/auth/signup
export const signupSchema = {
  body: Type.Object({
    username: Type.String({ 
      minLength: 3, 
      maxLength: 10,
      pattern: '^\\S+$',
      description: 'Username (3-10 characters, no spaces)'
    }),
    email: Type.String({ 
      format: 'email',
      description: 'Valid email address'
    }),
    password: Type.String({ 
      minLength: 5,
      pattern: '^(?=.*[A-Za-z])(?=.*\\d).+$',
      description: 'Password (minimum 5 characters, must contain both letters and numbers)'
    })
  }),
  response: {
    201: Type.Object({
      message: Type.String(),
      emailSent: Type.Boolean()
    }),
    400: ErrorResponse,
    409: ErrorResponse,
    500: ErrorResponse,
  }
};

// POST /api/auth/verify-email
export const verifyEmailSchema = {
  body: Type.Object({
    email: Type.String({ 
      format: 'email',
      description: 'Email address to verify'
    }),
    code: Type.String({ 
      minLength: 6,
      maxLength: 6,
      pattern: '^[0-9]{6}$',
      description: '6-digit verification code'
    })
  }),
  response: {
    200: Type.Object({
      message: Type.String()
    }),
    400: ErrorResponse,
    404: ErrorResponse,
    500: ErrorResponse,
  }
};

// POST /api/auth/resend-verification
export const resendVerificationSchema = {
  body: Type.Object({
    email: Type.String({ 
      format: 'email',
      description: 'Email address to resend code to'
    })
  }),
  response: {
    200: Type.Object({
      message: Type.String()
    }),
    400: ErrorResponse,
    404: ErrorResponse,
    500: ErrorResponse,
  }
};
