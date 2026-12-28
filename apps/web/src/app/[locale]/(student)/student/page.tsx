import { useTranslations } from 'next-intl';

export default function StudentPage() {
  return <Heading />;
}

function Heading() {
  const t = useTranslations('roles');
  return <h1 className="text-2xl font-semibold">{t('student')}</h1>;
}
