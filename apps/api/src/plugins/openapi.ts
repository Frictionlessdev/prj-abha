import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import fp from 'fastify-plugin';
import { jsonSchemaTransform, serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';
import type { FastifyInstance } from 'fastify';

export interface OpenapiPluginOptions {
  /** Swagger UI is only ever mounted outside production (D4). */
  production: boolean;
}

/** T0.6/D4: the spec is generated from the zod schemas registered on each route (via fastify-type-provider-zod) - never hand-written. */
export default fp<OpenapiPluginOptions>(async function openapiPlugin(fastify: FastifyInstance, opts) {
  fastify.setValidatorCompiler(validatorCompiler);
  fastify.setSerializerCompiler(serializerCompiler);

  await fastify.register(swagger, {
    openapi: {
      info: { title: 'Abha API', version: '0.0.0' },
    },
    transform: jsonSchemaTransform,
  });

  if (!opts.production) {
    await fastify.register(swaggerUi, { routePrefix: '/openapi-ui' });
  }

  fastify.get('/openapi.json', { schema: { hide: true } }, async () => fastify.swagger());
});
