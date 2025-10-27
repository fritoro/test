import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { Type, Static } from '@sinclair/typebox';
import {
	update2FA,
	setup2FAAuthenticator,
	verify2FAAuthenticator,
	verifyLoginOTP,
	resendLoginOTP
} from '../controllers/twofa.ts';
import { verifyToken } from '../middleware/verifyToken';

// Schema definitions
const update2FASchema = {
	body: Type.Object({
		method: Type.Number({ minimum: 0, maximum: 2 })
	}),
	response: {
		200: Type.Object({
			message: Type.String(),
			method: Type.Number()
		}),
		400: Type.Object({
			error: Type.String()
		}),
		500: Type.Object({
			error: Type.String()
		})
	}
};

const setupAuthenticatorSchema = {
	body: Type.Object({}),
	response: {
		200: Type.Object({
			secret: Type.String(),
			qrCode: Type.String()
		}),
		500: Type.Object({
			error: Type.String()
		})
	}
};

const verifyAuthenticatorSchema = {
	body: Type.Object({
		token: Type.String({ pattern: '^[0-9]{6}$' }),
		secret: Type.String()
	}),
	response: {
		200: Type.Object({
			message: Type.String(),
			enabled: Type.Boolean()
		}),
		400: Type.Object({
			error: Type.String()
		}),
		500: Type.Object({
			error: Type.String()
		})
	}
};

const verifyLoginOTPSchema = {
	body: Type.Object({
		userId: Type.Number(),
		code: Type.String({ pattern: '^[0-9]{6}$' })
	}),
	response: {
		200: Type.Object({
			message: Type.String(),
			user: Type.Object({
				id: Type.Number(),
				username: Type.String(),
				email: Type.String(),
				alias: Type.Union([Type.String(), Type.Null()]),
				avatarurl: Type.Optional(Type.Union([Type.String(), Type.Null()])),
				status: Type.String(),
				bio: Type.Optional(Type.String()),
				language: Type.Optional(Type.String()),
				twofa_method: Type.Optional(Type.Number())
			}, { additionalProperties: true }),
			accessToken: Type.String(),
			session: Type.Object({
				refreshToken: Type.String()
			})
		}),
		400: Type.Object({
			error: Type.String()
		}),
		401: Type.Object({
			error: Type.String()
		}),
		404: Type.Object({
			error: Type.String()
		}),
		500: Type.Object({
			error: Type.String()
		})
	}
};

const resendLoginOTPSchema = {
	body: Type.Object({
		userId: Type.Number()
	}),
	response: {
		200: Type.Object({
			message: Type.String()
		}),
		400: Type.Object({
			error: Type.String()
		}),
		500: Type.Object({
			error: Type.String()
		})
	}
};

export default async function twofaRoutes(fastify: FastifyInstance) {
	// Update 2FA method from settings (requires auth)
	fastify.post('/update', {
		preHandler: verifyToken,
		schema: update2FASchema,
		handler: update2FA
	});

	// Setup authenticator (generate QR code) (requires auth)
	fastify.post('/setup-authenticator', {
		preHandler: verifyToken,
		schema: setupAuthenticatorSchema,
		handler: setup2FAAuthenticator
	});

	// Verify authenticator setup (first token) (requires auth)
	fastify.post('/verify-authenticator', {
		preHandler: verifyToken,
		schema: verifyAuthenticatorSchema,
		handler: verify2FAAuthenticator
	});

	// Verify login OTP (both email and authenticator) (NO AUTH - part of login flow)
	fastify.post('/verify-login-otp', {
		schema: verifyLoginOTPSchema,
		handler: verifyLoginOTP
	});

	// Resend login OTP (email only) (NO AUTH - part of login flow)
	fastify.post('/resend-login-otp', {
		schema: resendLoginOTPSchema,
		handler: resendLoginOTP
	});
}
