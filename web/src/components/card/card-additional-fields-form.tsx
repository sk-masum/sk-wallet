'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export type CardAdditionalFieldsFormValues = {
  cardType: 'credit' | 'debit';
  creditLimit: string;
  provider: string;
  tags: string;
  billingDate: string;
  paymentDate: string;
};

type CardAdditionalFieldsFormProps = {
  action: (formData: FormData) => void | Promise<void>;
  initialValues: CardAdditionalFieldsFormValues;
};

export function CardAdditionalFieldsForm({
  action,
  initialValues,
}: CardAdditionalFieldsFormProps) {
  const [cardType, setCardType] = useState(initialValues.cardType);

  return (
    <form action={action} className='space-y-6'>
      <input type='hidden' name='card_type' value={cardType} />
      <div className='grid gap-4 sm:grid-cols-2'>
        <FormField id='card-type' label='Card Type'>
          <Select
            value={cardType}
            onValueChange={(value) => setCardType(value === 'credit' ? 'credit' : 'debit')}
          >
            <SelectTrigger id='card-type' className='w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='credit'>Credit</SelectItem>
              <SelectItem value='debit'>Debit</SelectItem>
            </SelectContent>
          </Select>
        </FormField>

        {cardType === 'credit' && (
          <FormField id='credit-limit' label='Credit Limit'>
            <Input
              id='credit-limit'
              name='credit_limit'
              type='number'
              min='0'
              max='99999999'
              step='any'
              defaultValue={initialValues.creditLimit}
              placeholder='Enter credit limit'
            />
          </FormField>
        )}

        <FormField id='provider' label='Provider (Optional)'>
          <Input
            id='provider'
            name='provider'
            defaultValue={initialValues.provider}
            maxLength={50}
            placeholder='e.g., HDFC, ICICI'
          />
        </FormField>

        <FormField id='tags' label='Tags (Optional)' hint='Separate tags with commas.'>
          <Input
            id='tags'
            name='tags'
            defaultValue={initialValues.tags}
            placeholder='e.g., travel, rewards'
          />
        </FormField>

        <FormField id='billing-date' label='Billing Date (Optional)'>
          <Input
            id='billing-date'
            name='billing_date'
            type='number'
            min='1'
            max='31'
            defaultValue={initialValues.billingDate}
            placeholder='Day of month (1-31)'
          />
        </FormField>

        <FormField id='payment-date' label='Payment Date (Optional)'>
          <Input
            id='payment-date'
            name='payment_date'
            type='number'
            min='1'
            max='31'
            defaultValue={initialValues.paymentDate}
            placeholder='Day of month (1-31)'
          />
        </FormField>
      </div>

      <Button type='submit' variant='primaryCta' size='mdWide' className='w-full sm:w-auto'>
        Save additional details
      </Button>
    </form>
  );
}
