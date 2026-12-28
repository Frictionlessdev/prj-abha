import { useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { routing } from '../../i18n/routing';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LandingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <Landing />;
}

function Landing() {
  const t = useTranslations('landing');
  return (
    <div className="flex flex-col gap-2">
      <h1 className="text-3xl font-semibold">{t('title')}</h1>
      <p className="text-lg">{t('subtitle')}</p>
    </div>
  );
}
