'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';

/** Renders nothing unless the browser actually offers to install the PWA. */
export function InstallHint() {
  const t = useTranslations('installHint');
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    function onBeforeInstallPrompt(event: Event) {
      event.preventDefault();
      setVisible(true);
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
  }, []);

  if (!visible) return null;
  return (
    <p role="status" className="tap-target flex items-center rounded bg-gray-100 px-3 text-base">
      {t('text')}
    </p>
  );
}
