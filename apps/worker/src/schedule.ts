import type { PgBoss } from 'pg-boss';

const IST = 'Asia/Kolkata';

/** T0.6/D3: every cron this app registers runs in IST - `tz` is mandatory here and can't be overridden, so a future job can't accidentally schedule in UTC. */
export async function scheduleIst(
  boss: PgBoss,
  name: string,
  cron: string,
  opts: Omit<NonNullable<Parameters<PgBoss['schedule']>[3]>, 'tz'> = {},
): Promise<void> {
  await boss.schedule(name, cron, {}, { ...opts, tz: IST });
}
