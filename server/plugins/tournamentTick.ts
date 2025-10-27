import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { tournamentManager } from '../tournamentManager';

export default fp(async function tournamentTickPlugin(fastify: FastifyInstance) {
  const interval = setInterval(() => {
    try {
      tournamentManager.tick(fastify.io);
    } catch (e) {
      fastify.log.error({ err: e }, 'tournament tick error');
    }
  }, 10_000);

  fastify.addHook('onClose', async () => {
    clearInterval(interval);
  });
});
