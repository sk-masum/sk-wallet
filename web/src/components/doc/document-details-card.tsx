import type { ReactNode } from 'react';

import { getDocumentPassTheme } from '@/components/doc/document-pass-theme';
import { CopyButton } from '@/components/ui/copy-button';
import { getDocumentCategoryLabel } from '@/constants/document/categories';
import { cn } from '@/lib/utils';
import { DocumentTypeCode, type UserDocument } from '@/models/document';
import { getDocumentDisplayTypeLabel } from '@/utils/document/label';

type DocumentDetails = UserDocument & {
  document_number?: string;
};

type DocumentDetailsCardProps = {
  document: DocumentDetails;
  showActions?: boolean;
  actions?: ReactNode;
  className?: string;
};

const RESERVED_METADATA_KEYS = new Set([
  'issued_date',
  'expiry_date',
  'address',
  'guardian_name',
  'other_details',
  'other_type_label',
  'custom_fields',
]);

function formatDateTime(value: string | null | undefined) {
  if (!value) return 'N/A';

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'N/A';

  return parsed.toLocaleString();
}

function getMetadataText(metadata: Record<string, unknown> | null | undefined, key: string) {
  if (!metadata) return '';
  const value = metadata[key];
  if (typeof value !== 'string') return '';
  return value.trim();
}

function getCustomMetadataEntries(metadata: Record<string, unknown> | null | undefined) {
  if (!metadata) return [];

  return Object.entries(metadata)
    .filter(([key, value]) => {
      if (RESERVED_METADATA_KEYS.has(key)) return false;
      return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean';
    })
    .map(([key, value]) => ({
      key,
      label: key.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase()),
      value: String(value).trim(),
    }))
    .filter((item) => item.value.length > 0);
}

export function DocumentDetailsCard({
  document,
  showActions = false,
  actions,
  className,
}: DocumentDetailsCardProps) {
  const customMetadata = getCustomMetadataEntries(document.metadata);
  const title = getDocumentDisplayTypeLabel(document.document_type, document.metadata);
  const documentNumber = document.document_number || document.masked_number;
  const category = String(document.category ?? 'other');
  const theme = getDocumentPassTheme(document.document_type);
  const PassIcon = theme.icon;
  const isPassport = document.document_type === DocumentTypeCode.PASSPORT;
  const labelClass = isPassport ? 'text-amber-100/70' : 'text-slate-600 dark:text-slate-300';
  const fields = [
    {
      key: 'issued-date',
      label: 'Issued date',
      value: getMetadataText(document.metadata, 'issued_date'),
    },
    {
      key: 'expiry-date',
      label: 'Expiry date',
      value: getMetadataText(document.metadata, 'expiry_date'),
    },
    {
      key: 'guardian-name',
      label: 'Guardian name',
      value: getMetadataText(document.metadata, 'guardian_name'),
    },
    { key: 'address', label: 'Address', value: getMetadataText(document.metadata, 'address') },
    {
      key: 'other-details',
      label: 'Other details',
      value: getMetadataText(document.metadata, 'other_details'),
    },
    {
      key: 'verified-at',
      label: 'Verified at',
      value: document.verified_at ? formatDateTime(document.verified_at) : '',
    },
    {
      key: 'expires-at',
      label: 'Expires at',
      value: document.expires_at ? formatDateTime(document.expires_at) : '',
    },
    ...customMetadata,
  ].filter((field) => field.value);

  return (
    <div className={cn('mx-auto w-full max-w-120 space-y-3', className)}>
      <article className='overflow-hidden rounded-2xl border border-white/15 shadow-xl'>
        <div className={cn('bg-linear-to-br px-5 py-5 text-white', theme.header)}>
          <div className='flex items-center justify-between gap-3'>
            <div className='flex min-w-0 items-center gap-3'>
              <span className='flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/15'>
                <PassIcon aria-hidden='true' className='h-6 w-6' />
              </span>
              <div className='min-w-0'>
                <p className='text-[10px] font-semibold uppercase tracking-[0.16em] text-white/80'>
                  Wallet pass
                </p>
                <h2 className='break-words text-lg font-semibold leading-tight'>{title}</h2>
              </div>
            </div>
            <span className='shrink-0 rounded-full border border-white/25 bg-white/15 px-2.5 py-1 text-[10px] font-semibold'>
              {getDocumentCategoryLabel(category)}
            </span>
          </div>
        </div>
        <div aria-hidden='true' className={cn('h-1 bg-linear-to-r', theme.accent)} />
        <div
          className={cn(
            'relative min-h-80 overflow-hidden p-5 text-slate-950 dark:text-slate-100 sm:min-h-96',
            theme.body,
            isPassport && 'text-amber-50 dark:text-amber-50',
          )}
        >
          <PassIcon
            aria-hidden='true'
            className='pointer-events-none absolute -right-6 bottom-0 h-40 w-40 opacity-[0.05]'
          />
          <div className='relative space-y-6'>
            <PassField
              label='Name on document'
              value={document.name_on_document || 'N/A'}
              labelClass={labelClass}
              prominent
            />
            <div className='grid grid-cols-2 gap-x-4 gap-y-5'>
              <PassField label='Document number' value={documentNumber} labelClass={labelClass} />
              {fields.map((field) => (
                <PassField
                  key={field.key}
                  label={field.label}
                  value={field.value}
                  labelClass={labelClass}
                />
              ))}
            </div>
            <p className={cn('text-xs', labelClass)}>
              Updated {formatDateTime(document.updated_at)}
            </p>
          </div>
        </div>
      </article>

      {showActions && actions ? <div className='grid grid-cols-3 gap-2'>{actions}</div> : null}
    </div>
  );
}

function PassField({
  label,
  value,
  labelClass,
  prominent = false,
}: {
  label: string;
  value: string;
  labelClass: string;
  prominent?: boolean;
}) {
  return (
    <div className='min-w-0'>
      <div className='flex items-center gap-1'>
        <p className={cn('text-[10px] font-semibold uppercase tracking-[0.14em]', labelClass)}>
          {label}
        </p>
        {value && (
          <CopyButton
            value={value}
            label={label}
            className={cn(
              'inline-flex h-7 w-7 items-center justify-center rounded hover:bg-black/10 dark:hover:bg-white/10',
              labelClass,
            )}
            showStatusIcon
            copyIconClassName='h-3.5 w-3.5'
            checkIconClassName='h-3.5 w-3.5 text-green-600'
          />
        )}
      </div>
      <p
        className={cn('break-words whitespace-pre-wrap text-sm font-medium', prominent && 'text-2xl')}
      >
        {value}
      </p>
    </div>
  );
}
