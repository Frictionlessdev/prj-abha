import { buildApp } from './app.js';

const fastify = await buildApp();

try {
  await fastify.listen({ host: '0.0.0.0', port: fastify.config.PORT });
} catch (err) {
  fastify.log.error(err);
  process.exitCode = 1;
}

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    void fastify.close().then(() => process.exit(0));
  });
}
