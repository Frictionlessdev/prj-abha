'use client';

import { useTranslations } from 'next-intl';
import { useRouter } from '../i18n/navigation';

const ROLES = ['student', 'parent', 'teacher', 'school_admin', 'operator'] as const;

/** T0.6/D1/D5: DEMO_MODE-only, rendered only when the server passes demoMode=true as a prop (never a NEXT_PUBLIC_ env var, so it can't be switched on from client config). Calls the real POST /dev/session, so the role comes from the same cookie T7.1 will issue for real - T7.1 only has to delete this component, not rework the layouts. */
export function RoleSwitcher({ demoMode }: { demoMode: boolean }) {
  const t = useTranslations('roleSwitcher');
  const router = useRouter();

  if (!demoMode) return null;

  async function switchTo(role: string) {
    await fetch('/api/dev/session', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    router.refresh();
  }

  return (
    <label className="tap-target flex items-center gap-2 text-base">
      <span className="sr-only">{t('label')}</span>
      <select
        aria-label={t('label')}
        defaultValue=""
        onChange={(e) => {
          if (e.target.value) void switchTo(e.target.value);
        }}
        className="tap-target rounded border border-gray-400 bg-white px-2 text-base"
      >
        <option value="" disabled>
          {t('label')}
        </option>
        {ROLES.map((role) => (
          <option key={role} value={role}>
            {role}
          </option>
        ))}
      </select>
    </label>
  );
}
