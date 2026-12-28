import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { RoleSwitcher } from './RoleSwitcher';

vi.mock('../i18n/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

const messages = { roleSwitcher: { label: 'Demo role' } };

function renderWithIntl(demoMode: boolean) {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <RoleSwitcher demoMode={demoMode} />
    </NextIntlClientProvider>,
  );
}

describe('RoleSwitcher', () => {
  it('renders nothing when demoMode is false', () => {
    const { container } = renderWithIntl(false);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders the role select when demoMode is true', () => {
    renderWithIntl(true);
    expect(screen.getByLabelText('Demo role')).toBeInTheDocument();
  });
});
