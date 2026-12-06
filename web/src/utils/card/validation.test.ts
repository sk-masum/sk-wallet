import { describe, expect, it } from 'vitest';

import { CardNetwork } from '@/models/card';
import { validateCardForm } from '@/utils/card/validation';

function buildInput(overrides: Partial<Parameters<typeof validateCardForm>[0]> = {}) {
  return {
    cardName: 'Primary Card',
    provider: 'Bank',
    number: '4111111111111111',
    holderName: 'JOHN DOE',
    cardType: 'credit',
    network: CardNetwork.VISA,
    expiryMonth: 12,
    expiryYearRaw: '2099',
    cvv: '123',
    ...overrides,
  };
}

describe('validateCardForm', () => {
  it('accepts RuPay card numbers starting with 6521', () => {
    const error = validateCardForm(
      buildInput({
        network: CardNetwork.RUPAY,
        number: '6521 1234 5678 9012',
      }),
    );

    expect(error).toBeNull();
  });

  it('accepts card numbers regardless of the selected network prefix', () => {
    const error = validateCardForm(
      buildInput({
        network: CardNetwork.RUPAY,
        number: '9911 1234 5678 9012',
      }),
    );

    expect(error).toBeNull();
  });

  it('accepts a number that does not match the selected network', () => {
    const error = validateCardForm(
      buildInput({
        network: CardNetwork.VISA,
        number: '5111 1111 1111 1111',
      }),
    );

    expect(error).toBeNull();
  });

  it('accepts valid Visa number', () => {
    const error = validateCardForm(
      buildInput({
        network: CardNetwork.VISA,
        number: '4111 1111 1111 1111',
      }),
    );

    expect(error).toBeNull();
  });

  it('accepts 19 digits for Amex while retaining its CVV validation', () => {
    const error = validateCardForm(
      buildInput({
        network: CardNetwork.AMEX,
        number: '4111 1111 1111 1111 111',
        cvv: '1234',
      }),
    );

    expect(error).toBeNull();
  });

  it('still rejects card numbers outside the supported length', () => {
    expect(validateCardForm(buildInput({ number: '123456789012' }))).toBe(
      'Card number must contain 13 to 19 digits.',
    );
    expect(validateCardForm(buildInput({ number: '12345678901234567890' }))).toBe(
      'Card number must contain 13 to 19 digits.',
    );
  });
});
