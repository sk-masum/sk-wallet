'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import { CardFace } from '@/components/card/card-face';
import { CardStatusSelect } from '@/components/card/card-status-select';
import { DeleteConfirmDialog } from '@/components/shared/delete-confirm-dialog';
import { DetailDialogContent } from '@/components/shared/detail-dialog-content';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogDescription,
  DialogTitle,
  ResponsiveDialogContent,
} from '@/components/ui/dialog';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { isCardStatus } from '@/constants/card/status';
import type { CardStatus, WalletCard } from '@/models/card';
import { clientApiDelete, clientApiPatch } from '@/lib/api/client';
import { useCardVaultStore } from '@/lib/stores/card-vault-store';
import { showToast } from '@/lib/toast';
import { cn } from '@/lib/utils';
import { resolveNetworkLabel } from '@/utils/card/network';
import { useDashboardFavorites } from '@/hooks/use-dashboard-favorites';
import { useMediaQuery } from '@/hooks/use-media-query';
import { CardDetail } from './card-detail';

type CardGridProps = {
  cards: WalletCard[];
  groupBy?: 'none' | 'provider' | 'network' | 'tags';
};

export function CardGrid({ cards, groupBy = 'none' }: CardGridProps) {
  const router = useRouter();
  const { hydrated, isFavorite, toggleFavorite } = useDashboardFavorites();
  const isMobile = useMediaQuery('(max-width: 640px)');
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [showCardNumber, setShowCardNumber] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<CardStatus>('active');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const updateCardStatus = useCardVaultStore((state) => state.updateCardStatus);

  useEffect(() => {
    setShowCardNumber(false);
    setConfirmDeleteOpen(false);
    setStatusDialogOpen(false);
  }, [selectedCardId]);

  const selectedCard = useMemo(
    () => cards.find((card) => String(card.id) === selectedCardId) ?? null,
    [cards, selectedCardId],
  );

  const groupedCards = useMemo(() => {
    if (groupBy === 'none') {
      return [{ title: '', cards }];
    }

    const groupMap = new Map<string, WalletCard[]>();

    for (const card of cards) {
      const tags = Array.isArray(card.tags)
        ? card.tags.map((tag) => String(tag).trim()).filter(Boolean)
        : [];
      const key =
        groupBy === 'provider'
          ? (card.provider ?? '').trim() || 'Unknown provider'
          : groupBy === 'network'
            ? resolveNetworkLabel(card.network) || 'Other network'
            : tags[0] || 'Untagged';
      const existing = groupMap.get(key);
      if (existing) {
        existing.push(card);
      } else {
        groupMap.set(key, [card]);
      }
    }

    return [...groupMap.entries()].map(([title, groupCards]) => ({ title, cards: groupCards }));
  }, [cards, groupBy]);

  useEffect(() => {
    if (groupBy === 'none') {
      setCollapsedGroups({});
      return;
    }

    setCollapsedGroups((prev) => {
      const next: Record<string, boolean> = {};
      for (const group of groupedCards) {
        next[group.title] = prev[group.title] ?? false;
      }
      return next;
    });
  }, [groupBy, groupedCards]);

  const toggleGroup = (groupTitle: string) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [groupTitle]: !prev[groupTitle],
    }));
  };

  const handleDelete = async () => {
    if (!selectedCardId || isDeleting) return;

    setIsDeleting(true);
    try {
      const { response } = await clientApiDelete<{ success?: boolean; error?: string }>(
        `/api/card/${selectedCardId}`,
      );
      if (!response.ok) {
        throw new Error('Delete failed');
      }

      setConfirmDeleteOpen(false);
      setSelectedCardId(null);
      showToast({ message: 'Card archived successfully.', variant: 'success' });
      router.refresh();
    } catch {
      showToast({ message: 'Unable to archive card. Please try again.', variant: 'error' });
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleNumberVisibility = () => {
    setShowCardNumber((prev) => !prev);
  };

  const openStatusDialog = () => {
    if (!selectedCard) return;
    const status = String(selectedCard.status ?? '').trim().toLowerCase();
    setSelectedStatus(isCardStatus(status) ? status : 'active');
    setStatusDialogOpen(true);
  };

  const handleStatusUpdate = async () => {
    if (!selectedCardId || isUpdatingStatus) return;

    setIsUpdatingStatus(true);
    try {
      const { response, data } = await clientApiPatch<{ error?: string }>(
        `/api/card/${selectedCardId}`,
        { status: selectedStatus },
      );
      if (!response.ok) {
        showToast({ message: data?.error || 'Unable to update card status.', variant: 'error' });
        return;
      }

      updateCardStatus(selectedCardId, selectedStatus);
      setStatusDialogOpen(false);
      showToast({ message: 'Card status updated successfully.', variant: 'success' });
      router.refresh();
    } catch {
      showToast({ message: 'Unable to update card status. Please try again.', variant: 'error' });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  return (
    <>
      <section className='mx-auto w-full max-w-5xl space-y-6'>
        {groupedCards.map((group) => (
          <div key={group.title || 'all-cards'} className='space-y-3'>
            {groupBy !== 'none' ? (
              <button
                type='button'
                onClick={() => toggleGroup(group.title)}
                aria-expanded={!collapsedGroups[group.title]}
                aria-controls={`card-group-${group.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                className='flex w-full items-center justify-between rounded-xl border border-border/65 bg-card/60 px-3 py-2 text-left transition-colors hover:bg-card'
              >
                <span className='text-sm font-semibold tracking-wide text-text-subtle uppercase'>
                  {group.title}
                </span>
                <span className='inline-flex items-center gap-2 text-xs text-text-subtle'>
                  {group.cards.length}
                  {collapsedGroups[group.title] ? (
                    <ChevronRight className='h-4 w-4' />
                  ) : (
                    <ChevronDown className='h-4 w-4' />
                  )}
                </span>
              </button>
            ) : null}

            <div
              id={`card-group-${group.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
              className={cn(
                collapsedGroups[group.title] && groupBy !== 'none'
                  ? 'hidden'
                  : 'lg:grid lg:grid-cols-2 lg:gap-6',
              )}
            >
              {group.cards.map((card, index) => {
                const id = String(card.id ?? 'N/A');
                const isSelected = selectedCardId === id;
                return (
                  <button
                    key={id}
                    type='button'
                    className={cn(
                      'group relative block w-full text-left transition-all duration-300 ease-out hover:-translate-y-1 active:scale-[0.995] focus-visible:outline-none',
                      'motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-6 motion-safe:duration-500',
                      index > 0 && '-mt-28 sm:-mt-42',
                      'lg:mt-0',
                    )}
                    style={{ animationDelay: `${Math.min(index, 7) * 70}ms` }}
                    onClick={() => setSelectedCardId(id)}
                    aria-label={`Open card ${id}`}
                  >
                    <span
                      className={cn(
                        'pointer-events-none absolute inset-x-4 -bottom-2 h-8 rounded-full bg-primary/20 blur-xl opacity-0 transition-opacity duration-300',
                        'group-hover:opacity-100 group-focus-visible:opacity-100',
                        isSelected && 'opacity-100',
                      )}
                    />
                    <div
                      className={cn(
                        'relative transition-transform duration-300 ease-out group-hover:scale-[1.01] group-focus-visible:scale-[1.01]',
                        isSelected && 'scale-[1.01]',
                      )}
                    >
                      <CardFace
                        card={card}
                        stackIndex={index}
                        className={
                          isSelected
                            ? 'shadow-[0_20px_36px_-18px_rgba(10,20,55,0.9),0_12px_24px_-16px_rgba(6,12,34,0.68)]'
                            : undefined
                        }
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      <Dialog
        open={Boolean(selectedCard)}
        onOpenChange={(open) => !open && setSelectedCardId(null)}
      >
        {selectedCard ? (
          <DetailDialogContent
            className={cn(
              'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 motion-safe:duration-300',
              isMobile && 'rounded-none',
            )}
          >
            <DialogTitle className='sr-only'>
              {selectedCard.card_name?.trim() || 'Card'} details
            </DialogTitle>
            <CardDetail
              selectedCard={selectedCard}
              showCardNumber={showCardNumber}
              toggleNumberVisibility={toggleNumberVisibility}
              openStatusDialog={openStatusDialog}
              isDeleting={isDeleting}
              setConfirmDeleteOpen={setConfirmDeleteOpen}
              hydrated={hydrated}
              isFavorite={isFavorite}
              toggleFavorite={toggleFavorite}
              router={router}
            />
          </DetailDialogContent>
        ) : null}
      </Dialog>
      <Dialog
        open={statusDialogOpen}
        onOpenChange={(open) => !isUpdatingStatus && setStatusDialogOpen(open)}
      >
        <ResponsiveDialogContent className='max-w-sm' showCloseButton={false}>
          <div className='space-y-4'>
            <div className='space-y-1'>
              <DialogTitle>Update card status</DialogTitle>
              <DialogDescription>Choose the current status for this card.</DialogDescription>
            </div>
            <CardStatusSelect
              value={selectedStatus}
              onStatusChange={setSelectedStatus}
              ariaLabel='Card status'
              triggerClassName='w-full'
              disabled={isUpdatingStatus}
            />
            <div className='flex justify-end gap-2'>
              <Button
                type='button'
                variant='outline'
                onClick={() => setStatusDialogOpen(false)}
                disabled={isUpdatingStatus}
              >
                Cancel
              </Button>
              <Button
                type='button'
                variant='primary'
                onClick={handleStatusUpdate}
                disabled={isUpdatingStatus}
              >
                {isUpdatingStatus ? 'Updating...' : 'Update status'}
              </Button>
            </div>
          </div>
        </ResponsiveDialogContent>
      </Dialog>
      <DeleteConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={(open) => !isDeleting && setConfirmDeleteOpen(open)}
        title='Archive card?'
        description='This marks the card as Replaced and keeps it in history.'
        confirmLabel='Archive'
        processingLabel='Archiving...'
        isProcessing={isDeleting}
        onConfirm={handleDelete}
      />
    </>
  );
}
