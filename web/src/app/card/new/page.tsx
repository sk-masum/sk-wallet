import { redirect } from 'next/navigation';

import { QuickAddForm } from '@/components/card/quick-add-form';
import { withCardFormPage } from '@/hoc/with-card-form-page';
import { getAuthenticatedUser } from '@/lib/auth/server';
import { createCardV2 } from '@/actions/card-creator-v2';

type NewCardPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default withCardFormPage<NewCardPageProps>(async function NewCardPage({ searchParams }) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect('/auth?next=/card/new');
  }

  const params = await searchParams;
  const errorMessage = params?.error
    ? Array.isArray(params.error)
      ? params.error[0]
      : params.error
    : null;

  return {
    pageTitle: 'Add Card',
    cardTitle: 'Add Your Card',
    cardDescription: 'Enter your card details. Additional settings can be configured later.',
    backHref: '/card',
    backButtonLabel: 'Back to cards',
    children: (
      <>
        {errorMessage && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-red-700 dark:text-red-400 text-sm font-medium">{errorMessage}</p>
          </div>
        )}
        <QuickAddForm onSubmit={createCardV2} />
      </>
    ),
  };
});
