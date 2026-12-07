import { describe, expect, it, vi } from 'vitest';

const { redirect } = vi.hoisted(() => ({
  redirect: vi.fn(),
}));

vi.mock('next/navigation', () => ({ redirect }));

import HomePage from './page';

describe('home page', () => {
  it('opens the card list', () => {
    HomePage();
    expect(redirect).toHaveBeenCalledWith('/card');
  });
});
