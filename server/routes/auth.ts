// src/routes/auth.ts
import type { FastifyInstance } from 'fastify';
import { Login, SignUp, Logout, VerifyEmail, ResendVerificationEmail } from '../controllers/auth.ts';
import { getUsers } from '../controllers/users.ts';
import { signinSchema, signupSchema, verifyEmailSchema, resendVerificationSchema } from '../schemas/authSchemas.ts';


export async function AuthRoutes(fastify: FastifyInstance) {
  const authTight = { config: { rateLimit: { max: 5, timeWindow: '1 minute' } } } as const;
  fastify.post('/signin', { ...authTight, schema: signinSchema }, Login);
  fastify.post('/signup', { ...authTight, schema: signupSchema }, SignUp);
  fastify.post('/verify-email', { ...authTight, schema: verifyEmailSchema }, VerifyEmail);
  fastify.post('/resend-verification', { ...authTight, schema: resendVerificationSchema }, ResendVerificationEmail);
  fastify.get('/logout', authTight, Logout);
}
