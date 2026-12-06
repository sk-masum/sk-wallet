import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getCard, putCard, redirect } = vi.hoisted(() => ({
  getCard: vi.fn(),
  putCard: vi.fn(),
  redirect: vi.fn((url: string): never => {
    throw new Error(`redirect:${url}`);
  }),
}));

vi.mock('next/navigation', () => ({ redirect }));
vi.mock('@/lib/api/server', () => ({ serverApiGet: getCard, serverApiPut: putCard }));

import { updateAdditionalFields } from './actions';

const card = {
  id: 1,
  card_name: 'Card',
  number: '4111111111111111',
  cvv: '123',
  holder_name: 'Holder',
  network: 1,
  expiry_month: 12,
  expiry_year: 2099,
  color_name: 'Blue Indigo',
  tags: [],
  provider: null,
  isCredit: false,
  status: 'blocked',
};

describe('additional card details', () => {
  beforeEach(() => {
    getCard.mockReset();
    putCard.mockReset();
    redirect.mockClear();
    getCard.mockResolvedValue({ response: { ok: true, status: 200 }, data: { data: card } });
    putCard.mockResolvedValue({ response: { ok: true, status: 200 }, data: {} });
  });

  it('saves additional details without overwriting the card status', async () => {
    const data = new FormData();
    data.set('card_type', 'debit');
    data.set('provider', 'New Bank');
    data.set('status', 'active');

    await expect(updateAdditionalFields('1', data)).rejects.toThrow('redirect:');
    expect(putCard).toHaveBeenCalledWith(
      '/api/card/1',
      expect.objectContaining({ provider: 'New Bank' }),
    );
    expect(putCard.mock.calls[0][1]).not.toHaveProperty('status');
  });

  it('saves without a status field', async () => {
    const data = new FormData();
    data.set('card_type', 'debit');
    await expect(updateAdditionalFields('1', data)).rejects.toThrow(
      'Additional%20details%20updated.',
    );
    expect(putCard.mock.calls[0][1]).not.toHaveProperty('status');
  });
});
