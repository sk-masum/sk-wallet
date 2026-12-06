import { redirect } from 'next/navigation';

import {
  CardAdditionalFieldsForm,
  type CardAdditionalFieldsFormValues,
} from '@/components/card/card-additional-fields-form';
import { withCardFormPage } from '@/hoc/with-card-form-page';
import { serverApiGet } from '@/lib/api/server';
import type { WalletCard } from '@/models/card';
import { updateAdditionalFields } from './actions';

type AdditionalFieldsPageProps = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default withCardFormPage<AdditionalFieldsPageProps>(
  async function AdditionalCardFieldsPage({ params, searchParams }) {
    const { id } = await params;
    const query = await searchParams;
    const errorMessage = query?.error
      ? Array.isArray(query.error)
        ? query.error[0]
        : query.error
      : null;
    const successMessage = query?.success
      ? Array.isArray(query.success)
        ? query.success[0]
        : query.success
      : null;

    const { response, data: result } = await serverApiGet<{ data?: WalletCard }>(
      `/api/card/${id}`,
    );

    if (response.status === 401) {
      redirect(`/auth?next=/card/${id}/additional`);
    }

    if (!response.ok || !result?.data) {
      redirect('/card');
    }

    const card = result.data;
    const initialValues: CardAdditionalFieldsFormValues = {
      cardType: card.isCredit ? 'credit' : 'debit',
      creditLimit: card.credit_limit == null ? '' : String(card.credit_limit),
      provider: String(card.provider ?? ''),
      tags: Array.isArray(card.tags) ? card.tags.join(', ') : '',
      billingDate: card.billing_date == null ? '' : String(card.billing_date),
      paymentDate: card.payment_date == null ? '' : String(card.payment_date),
    };

    return {
      pageTitle: 'Card Configurations',
      cardTitle: 'Manage Additional Details',
      cardDescription: 'Update provider, tags, credit limit, and billing dates.',
      backHref: '/card',
      backButtonLabel: 'Back to cards',
      children: (
        <div className='space-y-4'>
          {errorMessage && (
            <div className='rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-900/20'>
              <p className='text-sm font-medium text-red-700 dark:text-red-400'>{errorMessage}</p>
            </div>
          )}
          {successMessage && (
            <div className='rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-800 dark:bg-green-900/20'>
              <p className='text-sm font-medium text-green-700 dark:text-green-400'>
                {successMessage}
              </p>
            </div>
          )}
          <CardAdditionalFieldsForm
            action={updateAdditionalFields.bind(null, String(card.id))}
            initialValues={initialValues}
          />
        </div>
      ),
    };
  },
);
