import { beforeEach, describe, expect, it, vi } from 'vitest';

const { authenticate, postCard, redirect, revalidatePath } = vi.hoisted(() => ({
  authenticate: vi.fn(),
  postCard: vi.fn(),
  revalidatePath: vi.fn(),
  redirect: vi.fn((url: string): never => {
    throw new Error(`redirect:${url}`);
  }),
}));

vi.mock('next/navigation', () => ({ redirect }));
vi.mock('next/cache', () => ({ revalidatePath }));
vi.mock('@/lib/auth/server', () => ({ getAuthenticatedUser: authenticate }));
vi.mock('@/lib/api/server', () => ({ serverApiPost: postCard }));

import { createCardV2 } from './card-creator-v2';
import { CardNetwork } from '@/models/card';

const card = {
  cardName: 'Travel Card',
  network: CardNetwork.VISA,
  cardNumber: '4111 1111 1111 1111',
  expiryMonth: 12,
  expiryYear: 2099,
  cvv: '123',
  holderName: 'Card Holder',
  colorName: 'Blue Indigo',
  patternKey: 'dots',
  provider: 'Test Bank',
  billingDate: 10,
  paymentDate: 20,
  isCredit: true,
  creditLimit: 50000,
  tags: ['travel'],
};

describe('createCardV2', () => {
  beforeEach(() => {
    authenticate.mockReset().mockResolvedValue({ id: 'user' });
    postCard.mockReset();
    redirect.mockClear();
    revalidatePath.mockClear();
  });

  it('saves all details and accepts the API success response without an ID', async () => {
    postCard.mockResolvedValue({ response: { ok: true, status: 200 }, data: { success: true } });

    await expect(createCardV2(card)).resolves.toEqual({ success: true });
    expect(revalidatePath).toHaveBeenCalledWith('/card');
    expect(postCard).toHaveBeenCalledWith(
      '/api/card',
      expect.objectContaining({
        number: '4111111111111111',
        color_name: 'Blue Indigo::dots',
        holder_name: 'Card Holder',
        provider: 'Test Bank',
        billing_date: 10,
        payment_date: 20,
        isCredit: true,
        credit_limit: 50000,
        tags: ['travel'],
      }),
    );
  });

  it('returns API errors instead of reporting success', async () => {
    postCard.mockResolvedValue({
      response: { ok: false, status: 500 },
      data: { error: 'Unable to save card' },
    });

    await expect(createCardV2(card)).resolves.toEqual({
      success: false,
      error: 'Unable to save card',
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('creates a card whose number does not match the selected network', async () => {
    postCard.mockResolvedValue({ response: { ok: true, status: 200 }, data: { success: true } });

    await expect(createCardV2({ ...card, cardNumber: '5111111111111111' })).resolves.toEqual({
      success: true,
    });
    expect(postCard).toHaveBeenCalledWith(
      '/api/card',
      expect.objectContaining({ number: '5111111111111111', network: CardNetwork.VISA }),
    );
  });

  it('rejects invalid details before calling the API', async () => {
    const result = await createCardV2({ ...card, cvv: '12' });

    expect(result).toEqual({
      success: false,
      error: 'CVV must be 3 digits for the selected network.',
    });
    expect(postCard).not.toHaveBeenCalled();
  });

  it('redirects to authentication when the API session expires', async () => {
    postCard.mockResolvedValue({ response: { ok: false, status: 401 }, data: null });

    await expect(createCardV2(card)).rejects.toThrow('redirect:/auth?next=/card/new');
  });
});
