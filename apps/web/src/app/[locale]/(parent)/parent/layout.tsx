import { requireRoleOrRedirect } from '../../../../lib/require-role';

export default async function ParentLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireRoleOrRedirect(locale, ['parent']);
  return <>{children}</>;
}
