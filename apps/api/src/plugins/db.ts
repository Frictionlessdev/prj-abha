import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { createClient, type Db } from '@abha/db';

declare module 'fastify' {
  interface FastifyInstance {
    db: Db;
  }
}

/** Decorates `fastify.db` with the shared, lazily-connecting pool from @abha/db - never a second, ad-hoc connection. */
export default fp(async function dbPlugin(fastify: FastifyInstance) {
  fastify.decorate('db', createClient());
});
