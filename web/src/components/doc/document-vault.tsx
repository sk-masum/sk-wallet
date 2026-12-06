'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronRight } from 'lucide-react';

import { useDashboardFavorites } from '@/hooks/use-dashboard-favorites';
import { DocumentDetailsCard } from '@/components/doc/document-details-card';
import { getDocumentPassTheme } from '@/components/doc/document-pass-theme';
import NoDocIcon from '@/components/icons/nodoc-icon';
import { DeleteConfirmDialog } from '@/components/shared/delete-confirm-dialog';
import { DetailDialogContent } from '@/components/shared/detail-dialog-content';
import { withVaultBootstrap } from '@/hoc/with-vault-bootstrap';
import { useDetailsErrorToast } from '@/hooks/use-details-error-toast';
import { useEntityDetailsDialog } from '@/hooks/use-entity-details-dialog';
import { useResetStateOnChange } from '@/hooks/use-reset-state-on-change';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogTitle } from '@/components/ui/dialog';
import { getDocumentCategoryLabel } from '@/constants/document/categories';
import { clientApiDelete, clientApiGet } from '@/lib/api/client';
import { selectVisibleDocuments, useDocumentVaultStore } from '@/lib/stores/document-vault-store';
import { showToast } from '@/lib/toast';
import { cn } from '@/lib/utils';
import { DocumentTypeCode, type UserDocument } from '@/models/document';
import { getDocumentDisplayTypeLabel } from '@/utils/document/label';
import { DialogActions } from '../shared/dialog-actions';

type DocumentVaultProps = {
  initialDocuments: UserDocument[];
  initialError?: string;
};

function DocumentVaultContent({ initialDocuments, initialError = '' }: DocumentVaultProps) {
  const router = useRouter();
  const { hydrated, isFavorite, toggleFavorite } = useDashboardFavorites();
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const documents = useDocumentVaultStore((state) => state.documents);
  const visibleDocuments = useDocumentVaultStore(selectVisibleDocuments);
  const removeDocument = useDocumentVaultStore((state) => state.removeDocument);

  const {
    selectedItem,
    setSelectedItem,
    detailData: selectedDocumentDetail,
    detailsError,
    dialogOpen,
    closeDialog,
  } = useEntityDetailsDialog<'document', UserDocument & { document_number?: string }>({
    fetchDetails: async (item) => {
      const { response, data } = await clientApiGet<{
        data?: UserDocument & { document_number?: string };
        error?: string;
      }>(`/api/document/${item.id}`);

      if (!response.ok || !data?.data) {
        throw new Error(data?.error || 'Failed to load document details.');
      }

      return data.data;
    },
    getErrorMessage: () => 'Failed to load document details.',
  });

  useResetStateOnChange(selectedItem?.id, setConfirmDeleteOpen, false);

  useDetailsErrorToast(detailsError);

  const selectedDocument = useMemo(() => {
    if (selectedDocumentDetail) return selectedDocumentDetail;
    if (!selectedItem) return null;

    return documents.find((doc) => doc.id === selectedItem.id) ?? null;
  }, [documents, selectedDocumentDetail, selectedItem]);

  const handleDelete = async () => {
    if (!selectedDocument || isDeleting) return;

    setIsDeleting(true);
    try {
      const { response, data } = await clientApiDelete<{ success?: boolean; error?: string }>(
        `/api/document/${selectedDocument.id}`,
      );

      if (!response.ok) {
        showToast({
          message: data?.error || 'Failed to delete document.',
          variant: 'error',
        });
        return;
      }

      showToast({
        message: 'Document deleted successfully.',
        variant: 'success',
      });

      setConfirmDeleteOpen(false);
      closeDialog();
      removeDocument(selectedDocument.id);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <section className='vault-listing-shell'>
      {visibleDocuments.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className='text-base'>
              {documents.length === 0 ? 'No documents yet' : 'No matching documents'}
            </CardTitle>
            <CardDescription>
              {documents.length === 0
                ? 'Add Aadhaar, PAN, voter ID, driving license, or ration card details from the add document page.'
                : 'Try changing your search or type filter, or add a new document.'}
            </CardDescription>
          </CardHeader>
          {documents.length > 0 ? (
            <CardContent className='flex justify-center pb-6 pt-0'>
              <NoDocIcon className='h-28 w-full max-w-65' />
            </CardContent>
          ) : null}
        </Card>
      ) : (
        <div className='lg:grid lg:grid-cols-2 lg:gap-6'>
          {visibleDocuments.map((doc, index) => {
            const label = getDocumentDisplayTypeLabel(doc.document_type, doc.metadata);
            const theme = getDocumentPassTheme(doc.document_type);
            const PassIcon = theme.icon;
            const isPassport = doc.document_type === DocumentTypeCode.PASSPORT;

            return (
              <button
                key={doc.id}
                type='button'
                className={cn(
                  'vault-list-item-trigger group relative block w-full rounded-2xl hover:z-10 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                  index > 0 && '-mt-28 lg:mt-0',
                )}
                style={{ animationDelay: `${Math.min(index, 9) * 65}ms` }}
                onClick={() =>
                  setSelectedItem({ id: doc.id, type: 'document', href: `/doc/${doc.id}` })
                }
              >
                <Card className='vault-list-card overflow-hidden bg-card'>
                  <div
                    className={cn(
                      'relative overflow-hidden bg-linear-to-br px-4 py-4 text-white',
                      theme.header,
                    )}
                  >
                    <div className='pointer-events-none absolute -right-8 -top-12 h-32 w-32 rounded-full bg-white/10 blur-2xl' />
                    <div className='relative flex items-center justify-between gap-3'>
                      <div className='flex min-w-0 items-center gap-3'>
                        <span
                          className={cn(
                            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
                            isPassport
                              ? 'border-amber-200/50 bg-amber-200/10 text-amber-100'
                              : 'border-white/25 bg-white/15',
                          )}
                        >
                          <PassIcon aria-hidden='true' className='h-5 w-5' />
                        </span>
                        <div className='min-w-0'>
                          <p className='text-[10px] font-semibold uppercase tracking-[0.16em] text-white/80'>
                            Wallet pass
                          </p>
                          <p className='truncate text-base font-semibold leading-tight'>{label}</p>
                        </div>
                      </div>
                      <span className='shrink-0 rounded-full border border-white/25 bg-white/15 px-2.5 py-1 text-[10px] font-semibold'>
                        {getDocumentCategoryLabel(doc.category)}
                      </span>
                    </div>
                  </div>
                  <div aria-hidden='true' className={cn('h-1 bg-linear-to-r', theme.accent)} />
                  <div
                    className={cn(
                      'relative overflow-hidden space-y-3 px-4 py-4 text-slate-950 dark:text-slate-100',
                      theme.body,
                      isPassport && 'text-amber-50 dark:text-amber-50',
                    )}
                  >
                    <PassIcon
                      aria-hidden='true'
                      className='pointer-events-none absolute -right-3 -bottom-5 h-24 w-24 opacity-[0.05]'
                    />
                    <div className='relative min-w-0'>
                      <p className={cn(
                        'text-[10px] font-semibold uppercase tracking-[0.14em]',
                        isPassport ? 'text-amber-100/70' : 'text-slate-600 dark:text-slate-300',
                      )}>
                        Document number
                      </p>
                      <p className='mt-1 truncate font-mono text-sm font-medium'>
                        {doc.masked_number}
                      </p>
                    </div>
                    <div className={cn(
                      'relative flex items-end justify-between gap-3 border-t border-dashed pt-3',
                      isPassport ? 'border-amber-100/25' : 'border-slate-400/40 dark:border-slate-500/50',
                    )}>
                      <div className='min-w-0'>
                        <p className={cn(
                          'text-[10px] font-semibold uppercase tracking-[0.14em]',
                          isPassport ? 'text-amber-100/70' : 'text-slate-600 dark:text-slate-300',
                        )}>
                          Name on document
                        </p>
                        <p className='mt-1 truncate text-sm font-medium'>
                          {doc.name_on_document || 'No name set'}
                        </p>
                      </div>
                      <ChevronRight
                        aria-hidden='true'
                        className={cn(
                          'h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5',
                          isPassport ? 'text-amber-100/70' : 'text-slate-600 dark:text-slate-300',
                        )}
                      />
                    </div>
                  </div>
                </Card>
              </button>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={(open) => !open && closeDialog()}>
        {selectedDocument ? (
          <DetailDialogContent>
            <DialogTitle className='sr-only'>
              {getDocumentDisplayTypeLabel(selectedDocument.document_type, selectedDocument.metadata)} details
            </DialogTitle>
            <DocumentDetailsCard
              document={{
                ...selectedDocument,
                ...(selectedDocumentDetail ? selectedDocumentDetail : {}),
              }}
              showActions
              actions={
                <DialogActions
                  layout='tiles'
                  handleDelete={() => setConfirmDeleteOpen(true)}
                  handleEdit={() => {
                    if (!selectedDocument) return;
                    router.push(`/doc/${selectedDocument.id}`);
                  }}
                  handleToggleFavorite={() => {
                    if (!selectedDocument) return;
                    toggleFavorite(`document:${selectedDocument.id}`);
                  }}
                  isSelectedFavorite={
                    hydrated && selectedDocument
                      ? isFavorite(`document:${selectedDocument.id}`)
                      : false
                  }
                  isProcessing={isDeleting}
                />
              }
            />
          </DetailDialogContent>
        ) : null}
      </Dialog>

      <DeleteConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={(open) => !isDeleting && setConfirmDeleteOpen(open)}
        title='Delete document?'
        description='This action cannot be undone.'
        confirmLabel='Delete'
        processingLabel='Deleting...'
        isProcessing={isDeleting}
        onConfirm={handleDelete}
      />
    </section>
  );
}

export const DocumentVault = withVaultBootstrap<DocumentVaultProps, UserDocument>(
  DocumentVaultContent,
  {
    useSetItems: () => useDocumentVaultStore((state) => state.setDocuments),
    getItems: (props) => props.initialDocuments,
    getError: (props) => props.initialError,
  },
);
