import { defineRouting } from 'next-intl/routing';

/** T0.6/D6: the shell's own i18n scope - en/hi only, en default per §6.3. */
export const routing = defineRouting({
  locales: ['en', 'hi'],
  defaultLocale: 'en',
});
