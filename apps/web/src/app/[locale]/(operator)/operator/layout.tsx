import { requireRoleOrRedirect } from '../../../../lib/require-role';

export default async function OperatorLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireRoleOrRedirect(locale, ['operator']);
  return <>{children}</>;
}
