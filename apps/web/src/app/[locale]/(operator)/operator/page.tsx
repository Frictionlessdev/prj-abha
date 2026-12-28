import { useTranslations } from 'next-intl';

export default function OperatorPage() {
  return <Heading />;
}

function Heading() {
  const t = useTranslations('roles');
  return <h1 className="text-2xl font-semibold">{t('operator')}</h1>;
}
