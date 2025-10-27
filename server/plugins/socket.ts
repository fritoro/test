import fp from 'fastify-plugin';
import fastifySocketIO from 'fastify-socket.io';
import type { FastifyInstance } from 'fastify';
import { socketAuthMiddleware } from '../middleware/socketAuth';
import { registerSocketHandlers } from '../socket/registerHandlers';
import { setIO } from '../lib/io';

export default fp(async function socketPlugin(fastify: FastifyInstance) {
  await fastify.register(fastifySocketIO, {
    cors: {
      origin: true,
      methods: ["GET", "POST"],
      credentials: true,
    },
    transports: ["polling", "websocket"],
  });

  fastify.addHook('onReady', async () => {
    // Make io available to non-fastify modules via controlled accessor (no globals)
    setIO(fastify.io);
    // Attach socket auth then register all handlers
    fastify.io.use(socketAuthMiddleware);
    registerSocketHandlers(fastify);
    fastify.log.info('🎮 Socket.IO ready');
  });
});
