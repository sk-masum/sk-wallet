'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';

import { getAuthenticatedUser } from '@/lib/auth/server';
import { serverApiPost } from '@/lib/api/server';
import type { CardCreatorV2Result, CardCreatorV2Submission } from '@/hooks/use-card-creator-v2';
import { buildCardAppearance } from '@/utils/card/theme';
import { validateCardForm } from '@/utils/card/validation';

export async function createCardV2(
  formData: CardCreatorV2Submission,
): Promise<CardCreatorV2Result> {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect('/auth?next=/card/new');
  }

  const validationError = validateCardForm({
    cardName: formData.cardName.trim(),
    network: formData.network,
    number: formData.cardNumber,
    expiryMonth: formData.expiryMonth,
    expiryYearRaw: String(formData.expiryYear),
    cvv: formData.cvv,
    holderName: formData.holderName.trim(),
    cardType: formData.isCredit ? 'credit' : 'debit',
    provider: (formData.provider ?? '').trim(),
    creditLimitRaw: String(formData.creditLimit ?? ''),
    billingDateRaw: String(formData.billingDate ?? ''),
    paymentDateRaw: String(formData.paymentDate ?? ''),
    tags: formData.tags,
  });
  if (validationError) return { success: false, error: validationError };

  let result: Awaited<ReturnType<typeof serverApiPost<{ success?: boolean; error?: string }>>>;
  try {
    result = await serverApiPost<{ success?: boolean; error?: string }>('/api/card', {
      number: formData.cardNumber.replace(/\D/g, ''),
      network: formData.network,
      expiry_month: formData.expiryMonth,
      expiry_year: formData.expiryYear,
      cvv: formData.cvv.replace(/\D/g, ''),
      holder_name: formData.holderName.trim(),
      card_name: formData.cardName.trim(),
      tags: formData.tags,
      color_name: buildCardAppearance(formData.colorName, formData.patternKey),
      provider: formData.provider?.trim() || null,
      credit_limit: formData.isCredit ? (formData.creditLimit ?? null) : null,
      billing_date: formData.billingDate ?? null,
      payment_date: formData.paymentDate ?? null,
      isCredit: formData.isCredit,
    });
  } catch {
    return { success: false, error: 'Unable to create card. Please try again.' };
  }

  if (result.response.status === 401) {
    redirect('/auth?next=/card/new');
  }
  if (!result.response.ok || !result.data?.success) {
    return { success: false, error: result.data?.error || 'Failed to create card.' };
  }

  revalidatePath('/card');
  return { success: true };
}
