import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/security/card-token', () => ({
  detokenizeCardNumber: (value: string) => value,
  detokenizeCardCvv: (value: string) => value,
  tokenizeCardNumber: (value: string) => value,
  tokenizeCardCvv: (value: string) => value,
}));

import { mapCardForResponse } from './shared';

describe('mapCardForResponse', () => {
  it('returns the saved provider and tags in the card response', () => {
    const result = mapCardForResponse({
      id: 1,
      provider_id: 2,
      provider: 'Test Bank',
      credit_limit: 50000,
      number: '4111111111111111',
      cvv: '123',
      tags: '["travel","rewards"]',
    });

    expect(result.provider).toBe('Test Bank');
    expect(result.tags).toEqual(['travel', 'rewards']);
  });

  it('rejects invalid stored tags instead of silently discarding them', () => {
    expect(() =>
      mapCardForResponse({
        id: 1,
        provider_id: null,
        provider: null,
        credit_limit: null,
        number: '',
        cvv: '',
        tags: '{"invalid":true}',
      }),
    ).toThrow('Invalid saved card tags');
  });
});
