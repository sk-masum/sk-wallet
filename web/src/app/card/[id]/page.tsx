import { redirect } from 'next/navigation';

import { QuickAddForm } from '@/components/card/quick-add-form';
import { withCardFormPage } from '@/hoc/with-card-form-page';
import { serverApiGet, serverApiPut } from '@/lib/api/server';
import { parseCardTags } from '@/utils/card/form-data';
import { buildCardAppearance, parseCardAppearance } from '@/utils/card/theme';
import { validateCardForm } from '@/utils/card/validation';
import { CardNetwork } from '@/models/card';
import type { CardCreatorV2Submission } from '@/hooks/use-card-creator-v2';

type EditCardPageProps = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

async function updateCard(cardId: string, formData: CardCreatorV2Submission) {
  'use server';

  const id = String(cardId ?? '').trim();

  if (!id) {
    redirect('/card?error=Invalid%20request');
  }

  const { response: existingCardResponse, data: existingCardJson } = await serverApiGet<{
    data?: { number?: string | number | null };
  }>(`/api/card/${id}`);

  if (existingCardResponse.status === 401) {
    redirect(`/auth?next=/card/${id}`);
  }

  if (!existingCardResponse.ok) {
    redirect(`/card/${id}?error=${encodeURIComponent('Card not found.')}`);
  }

  const existingCard = existingCardJson?.data;

  if (!existingCard) {
    redirect(`/card/${id}?error=${encodeURIComponent('Card not found.')}`);
  }

  const cardName = String(formData.cardName ?? '').trim();
  const provider = String(formData.provider ?? '').trim();
  const tags = parseCardTags(Array.isArray(formData.tags) ? formData.tags.join(',') : '');
  const creditLimitRaw = formData.creditLimit == null ? '' : String(formData.creditLimit);
  const billingDateRaw = formData.billingDate == null ? '' : String(formData.billingDate);
  const paymentDateRaw = formData.paymentDate == null ? '' : String(formData.paymentDate);
  const creditLimitValue = creditLimitRaw ? Number(creditLimitRaw.replace(/,/g, '')) : null;
  const billingDateValue = billingDateRaw ? Number(billingDateRaw) : null;
  const paymentDateValue = paymentDateRaw ? Number(paymentDateRaw) : null;
  const normalizedNumber = String(formData.cardNumber ?? '').replace(/\D/g, '');
  const holderName = String(formData.holderName ?? '').trim();
  const cardType = formData.isCredit ? 'credit' : 'debit';
  const network = Number(formData.network);
  const expiryMonth = Number(formData.expiryMonth);
  const expiryYearRaw = String(formData.expiryYear ?? '').trim();
  const cvv = String(formData.cvv ?? '');
  const submittedDigits = normalizedNumber.replace(/\D/g, '');
  const existingDigits = String(existingCard.number ?? '').replace(/\D/g, '');
  const skipCardNumberValidation = submittedDigits === existingDigits;

  const validationError = validateCardForm({
    cardName,
    tags,
    provider,
    creditLimitRaw,
    billingDateRaw,
    paymentDateRaw,
    number: normalizedNumber,
    holderName,
    cardType,
    network,
    expiryMonth,
    expiryYearRaw,
    cvv,
    skipCardNumberValidation,
  });

  if (validationError) {
    redirect(`/card/${id}?error=${encodeURIComponent(validationError)}`);
  }

  const { response, data: result } = await serverApiPut<{ error?: string }>(`/api/card/${id}`, {
    color_name: buildCardAppearance(formData.colorName, formData.patternKey),
    tags,
    card_name: cardName,
    provider: provider || null,
    credit_limit: cardType === 'credit' ? creditLimitValue : null,
    billing_date: Number.isInteger(billingDateValue) ? billingDateValue : null,
    payment_date: Number.isInteger(paymentDateValue) ? paymentDateValue : null,
    number: normalizedNumber,
    holder_name: holderName,
    expiry_month: expiryMonth,
    expiry_year: Number(expiryYearRaw),
    cvv: cvv.replace(/\D/g, ''),
    network,
    isCredit: cardType === 'credit',
  });

  if (response.status === 401) {
    redirect(`/auth?next=/card/${id}`);
  }

  if (!response.ok) {
    redirect(`/card/${id}?error=${encodeURIComponent(result?.error || 'Failed to update card')}`);
  }

  redirect(`/card?success=${encodeURIComponent('Card updated successfully.')}`);
}

export default withCardFormPage<EditCardPageProps>(async function EditCardPage({
  params,
  searchParams,
}) {
  const { id } = await params;
  const query = await searchParams;
  const errorMessage = query?.error
    ? Array.isArray(query.error)
      ? query.error[0]
      : query.error
    : null;

  const { response, data: result } = await serverApiGet<{ data?: any }>(`/api/card/${id}`);

  if (response.status === 401) {
    redirect(`/auth?next=/card/${id}`);
  }

  if (!response.ok) {
    redirect('/card');
  }

  const card = result?.data;

  if (!card) {
    redirect('/card');
  }

  const isCredit = Boolean(card.isCredit);
  const networkValue = Number(card.network);
  const network =
    networkValue === CardNetwork.RUPAY ||
    networkValue === CardNetwork.MASTERCARD ||
    networkValue === CardNetwork.AMEX
      ? networkValue
      : CardNetwork.VISA;
  const appearance = parseCardAppearance(String(card.color_name ?? ''));

  return {
    pageTitle: 'Edit Card',
    cardTitle: 'Update Card',
    cardDescription: 'Edit your card details.',
    backHref: '/card',
    backButtonLabel: 'Back to cards',
    children: (
      <div className='space-y-4'>
        {errorMessage && (
          <div className='rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-900/20'>
            <p className='text-sm font-medium text-red-700 dark:text-red-400'>{errorMessage}</p>
          </div>
        )}
        <QuickAddForm
          onSubmit={updateCard.bind(null, String(card.id))}
          initialValues={{
            cardName: String(card.card_name ?? ''),
            network,
            cardNumber: String(card.number ?? ''),
            holderName: String(card.holder_name ?? ''),
            expiryMonth: Number(card.expiry_month ?? 0),
            expiryYear: Number(card.expiry_year ?? 0),
            cvv: String(card.cvv ?? ''),
            colorName: appearance.colorName,
            patternKey: appearance.patternKey,
            provider: String(card.provider ?? ''),
            creditLimit: card.credit_limit == null ? undefined : Number(card.credit_limit),
            billingDate: card.billing_date == null ? undefined : Number(card.billing_date),
            paymentDate: card.payment_date == null ? undefined : Number(card.payment_date),
            isCredit,
            tags: Array.isArray(card.tags) ? card.tags : [],
          }}
        />
      </div>
    ),
  };
});
