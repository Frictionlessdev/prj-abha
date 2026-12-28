import { randomUUID } from 'node:crypto';
import Fastify, { type FastifyInstance } from 'fastify';
import { loadApiEnv, type ApiEnv } from './env.js';
import cookiePlugin from './plugins/cookie.js';
import dbPlugin from './plugins/db.js';
import loggingPlugin from './plugins/logging.js';
import openapiPlugin from './plugins/openapi.js';
import rateLimitPlugin from './plugins/rate-limit.js';
import devSseRoutes from './routes/dev-sse.js';
import healthRoutes from './routes/health.js';
import sessionRoutes from './routes/session.js';

declare module 'fastify' {
  interface FastifyInstance {
    config: ApiEnv;
  }
}

export interface BuildAppOptions {
  env?: ApiEnv;
}

/** A factory, not a singleton - tests build a real app per test case against a real (test) Postgres, never a mocked server. */
export async function buildApp(opts: BuildAppOptions = {}): Promise<FastifyInstance> {
  const env = opts.env ?? loadApiEnv();

  const fastify = Fastify({
    genReqId: (req) => {
      const incoming = req.headers['x-request-id'];
      return typeof incoming === 'string' && incoming.length > 0 ? incoming : randomUUID();
    },
    logger:
      env.NODE_ENV === 'test'
        ? false
        : {
            level: 'info',
            transport: env.NODE_ENV === 'development' ? { target: 'pino-pretty' } : undefined,
          },
  });

  fastify.decorate('config', env);

  await fastify.register(loggingPlugin);
  await fastify.register(dbPlugin);
  await fastify.register(rateLimitPlugin);
  await fastify.register(cookiePlugin, { secret: env.SESSION_SECRET });
  await fastify.register(openapiPlugin, { production: env.NODE_ENV === 'production' });

  await fastify.register(healthRoutes);
  await fastify.register(sessionRoutes);
  await fastify.register(devSseRoutes);

  return fastify;
}
