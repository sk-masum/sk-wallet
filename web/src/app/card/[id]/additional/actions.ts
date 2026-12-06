'use server';

import { redirect } from 'next/navigation';

import { serverApiGet, serverApiPut } from '@/lib/api/server';
import type { WalletCard } from '@/models/card';
import { parseCardTags } from '@/utils/card/form-data';
import { validateCardFormFields } from '@/utils/card/validation';

export async function updateAdditionalFields(cardId: string, formData: FormData) {
  const id = String(cardId ?? '').trim();
  if (!id) {
    redirect('/card?error=Invalid%20request');
  }

  const { response: existingCardResponse, data: existingCardResult } = await serverApiGet<{
    data?: WalletCard;
  }>(`/api/card/${id}`);

  if (existingCardResponse.status === 401) {
    redirect(`/auth?next=/card/${id}/additional`);
  }

  const card = existingCardResult?.data;
  if (!existingCardResponse.ok || !card) {
    redirect('/card');
  }

  const cardType = String(formData.get('card_type') ?? '').trim().toLowerCase();
  const provider = String(formData.get('provider') ?? '').trim();
  const tags = parseCardTags(String(formData.get('tags') ?? ''));
  const creditLimitRaw = String(formData.get('credit_limit') ?? '').trim();
  const billingDateRaw = String(formData.get('billing_date') ?? '').trim();
  const paymentDateRaw = String(formData.get('payment_date') ?? '').trim();
  const validationErrors = validateCardFormFields({
    cardName: String(card.card_name ?? ''),
    tags,
    provider,
    creditLimitRaw,
    billingDateRaw,
    paymentDateRaw,
    number: '',
    holderName: String(card.holder_name ?? ''),
    cardType,
    network: Number(card.network),
    expiryMonth: Number(card.expiry_month),
    expiryYearRaw: String(card.expiry_year ?? ''),
    cvv: String(card.cvv ?? ''),
    skipCardNumberValidation: true,
  });
  const validationError =
    validationErrors.card_type ??
    validationErrors.provider ??
    validationErrors.tags ??
    validationErrors.credit_limit ??
    validationErrors.billing_date ??
    validationErrors.payment_date;

  if (validationError) {
    redirect(`/card/${id}/additional?error=${encodeURIComponent(validationError)}`);
  }

  const creditLimit = creditLimitRaw ? Number(creditLimitRaw.replace(/,/g, '')) : null;
  const billingDate = billingDateRaw ? Number(billingDateRaw) : null;
  const paymentDate = paymentDateRaw ? Number(paymentDateRaw) : null;
  const { response, data: result } = await serverApiPut<{ error?: string }>(`/api/card/${id}`, {
    color_name: card.color_name ?? '',
    tags,
    card_name: card.card_name ?? '',
    provider: provider || null,
    credit_limit: cardType === 'credit' ? creditLimit : null,
    billing_date: Number.isInteger(billingDate) ? billingDate : null,
    payment_date: Number.isInteger(paymentDate) ? paymentDate : null,
    number: String(card.number ?? '').replace(/\D/g, ''),
    holder_name: card.holder_name ?? '',
    expiry_month: Number(card.expiry_month),
    expiry_year: Number(card.expiry_year),
    cvv: String(card.cvv ?? '').replace(/\D/g, ''),
    network: Number(card.network),
    isCredit: cardType === 'credit',
  });

  if (response.status === 401) {
    redirect(`/auth?next=/card/${id}/additional`);
  }

  if (!response.ok) {
    redirect(
      `/card/${id}/additional?error=${encodeURIComponent(
        result?.error || 'Failed to update additional card details.',
      )}`,
    );
  }

  redirect(`/card/${id}/additional?success=${encodeURIComponent('Additional details updated.')}`);
}
