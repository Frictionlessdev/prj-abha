import type { Job, WorkHandler } from 'pg-boss';
import type { Logger } from 'pino';

export const HEARTBEAT_QUEUE = 'system.heartbeat';

/** T0.6/D3: the real, minimal proof pg-boss runs for real - every call logs its job id and resolves. No real daily-pipeline logic lives here (that arrives with each job's own task). */
export function createHeartbeatHandler(logger: Logger): WorkHandler<unknown, void> {
  return async (jobs: Job<unknown>[]) => {
    for (const job of jobs) {
      logger.info({ jobId: job.id }, 'heartbeat');
    }
  };
}
