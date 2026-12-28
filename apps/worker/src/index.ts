import pino from 'pino';
import { createBoss } from './boss.js';
import { loadWorkerEnv } from './env.js';
import { createHeartbeatHandler, HEARTBEAT_QUEUE } from './jobs/heartbeat.js';
import { scheduleIst } from './schedule.js';

const env = loadWorkerEnv();
const logger = pino(env.NODE_ENV === 'development' ? { transport: { target: 'pino-pretty' } } : {});

const boss = createBoss(env.DATABASE_URL);
boss.on('error', (err: Error) => logger.error(err, 'pg-boss error'));

await boss.start();
await boss.createQueue(HEARTBEAT_QUEUE);
await scheduleIst(boss, HEARTBEAT_QUEUE, '* * * * *');
await boss.work(HEARTBEAT_QUEUE, createHeartbeatHandler(logger));

logger.info('worker started');

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    void boss.stop({ graceful: true }).then(() => process.exit(0));
  });
}
