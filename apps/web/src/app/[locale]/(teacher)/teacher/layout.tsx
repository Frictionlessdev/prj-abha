import { requireRoleOrRedirect } from '../../../../lib/require-role';

/** T0.6/D5a: school_admin maps to this same layout for now - a distinct admin layout arrives alongside T1.4's content-review UI, school_admin's actual first real feature. */
export default async function TeacherLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireRoleOrRedirect(locale, ['teacher', 'school_admin']);
  return <>{children}</>;
}
