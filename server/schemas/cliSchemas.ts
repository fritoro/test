import { Type } from '@sinclair/typebox';

/**
 * CLI Routes Schema Validation
 * Provides Fastify schema validation for CLI endpoints
 */

const ErrorResponse = Type.Object({
  error: Type.Optional(Type.String()),
  message: Type.Optional(Type.String())
});

// POST /api/cli/authorize
export const authorizeCliSchema = {
  body: Type.Object({
    socketId: Type.String({ 
      minLength: 1,
      description: 'Socket ID for CLI authorization'
    })
  }),
  response: {
    200: Type.Object({
      success: Type.Boolean(),
      cliToken: Type.Optional(Type.String()),
      message: Type.Optional(Type.String())
    }),
    400: ErrorResponse,
    401: ErrorResponse,
    500: ErrorResponse,
  }
};

// POST /api/cli/move
export const cliMoveSchema = {
  body: Type.Object({
    direction: Type.Union([
      Type.Literal('up'),
      Type.Literal('down')
    ], {
      description: 'Paddle movement direction'
    })
  }),
  response: {
    200: Type.Object({
      message: Type.Optional(Type.String())
    }),
    400: ErrorResponse,
    401: ErrorResponse,
    500: ErrorResponse,
  }
};
