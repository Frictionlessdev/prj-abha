import { useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { routing } from '../../../i18n/routing';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function OfflinePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <Offline />;
}

function Offline() {
  const t = useTranslations('offline');
  return (
    <div className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold">{t('title')}</h1>
      <p className="text-lg">{t('body')}</p>
    </div>
  );
}
