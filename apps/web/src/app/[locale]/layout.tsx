import type { Metadata } from 'next';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { InstallHint } from '../../components/InstallHint';
import { LocaleSwitcher } from '../../components/LocaleSwitcher';
import { RoleSwitcher } from '../../components/RoleSwitcher';
import { SwRegister } from '../../components/SwRegister';
import { routing } from '../../i18n/routing';
import '../globals.css';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'app' });
  return { title: t('name') };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  setRequestLocale(locale);
  const messages = await getMessages();
  const demoMode = process.env.DEMO_MODE === 'true' || process.env.DEMO_MODE === '1';

  return (
    <html lang={locale}>
      <body className="min-h-screen bg-white text-gray-900">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <header className="flex items-center justify-between gap-4 border-b border-gray-200 p-3">
            <LocaleSwitcher />
            <RoleSwitcher demoMode={demoMode} />
          </header>
          <main className="p-4">{children}</main>
          <InstallHint />
          <SwRegister />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
