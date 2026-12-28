import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { LocaleSwitcher } from './LocaleSwitcher';

const replace = vi.fn();
vi.mock('../i18n/navigation', () => ({
  useRouter: () => ({ replace }),
  usePathname: () => '/student',
}));

const messages = { localeSwitcher: { label: 'Language' } };

describe('LocaleSwitcher', () => {
  it('replaces the current path with the newly-selected locale', () => {
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <LocaleSwitcher />
      </NextIntlClientProvider>,
    );

    fireEvent.change(screen.getByLabelText('Language'), { target: { value: 'hi' } });

    expect(replace).toHaveBeenCalledWith('/student', { locale: 'hi' });
  });
});
