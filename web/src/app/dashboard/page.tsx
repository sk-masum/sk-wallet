import { redirect } from 'next/navigation';

import { DashboardOverview } from '@/components/dashboard/dashboard-overview';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { serverApiGet } from '@/lib/api/server';
import { getAuthenticatedUser } from '@/lib/auth/server';
import type { DashboardData } from '@/models/dashboard';

export default async function DashboardPage() {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect('/auth?next=/dashboard');
  }

  const { response, data } = await serverApiGet<{ data?: DashboardData; error?: string }>(
    '/api/dashboard',
  );

  if (response.status === 401) {
    redirect('/auth?next=/dashboard');
  }

  if (!response.ok || !data?.data) {
    return (
      <main className='mx-auto w-full max-w-3xl px-4 py-12'>
        <Card>
          <CardHeader>
            <CardTitle>Dashboard unavailable</CardTitle>
            <CardDescription>We could not load your dashboard data right now.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className='text-sm text-muted-foreground'>
              {data?.error ?? 'Please refresh and try again.'}
            </p>
          </CardContent>
        </Card>
      </main>
    );
  }

  return <DashboardOverview data={data.data} />;
}
