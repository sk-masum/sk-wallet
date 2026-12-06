import { Activity, Eye, EyeOff, SlidersHorizontal } from 'lucide-react';
import type { WalletCard } from '@/models/card';
import { Button } from '../ui/button';
import { responsiveIconSizes } from '../ui/icon-sizes';
import { CardFace } from './card-face';
import { cn } from '@/lib/utils';
import { DialogActions } from '../shared/dialog-actions';
import { SURFACE_REVEAL_CLASS } from '@/constants/ui/animation';

interface CardDetailProps {
  selectedCard: WalletCard;
  showCardNumber: boolean;
  isDeleting: boolean;
  hydrated: boolean;
  router: { push: (href: string) => void };
  toggleNumberVisibility: () => void;
  openStatusDialog: () => void;
  setConfirmDeleteOpen: (open: boolean) => void;
  isFavorite: (itemId: string) => boolean;
  toggleFavorite: (itemId: string) => void;
}

export function CardDetail({
  selectedCard,
  showCardNumber,
  toggleNumberVisibility,
  openStatusDialog,
  isDeleting,
  setConfirmDeleteOpen,
  hydrated,
  isFavorite,
  toggleFavorite,
  router,
}: CardDetailProps) {
  return (
    <div className='mx-auto w-full max-w-120 space-y-3'>
      <article className='overflow-hidden rounded-2xl border border-white/15 shadow-xl'>
        <CardFace
          card={selectedCard}
          showCardNumber={showCardNumber}
          showCreditLimit
          expiryAlignStart
          className='min-h-80 rounded-none border-0 shadow-none sm:min-h-96'
          allowCopyNumber
          allowCopyExpiry
          allowCopyCvv
        />
        {selectedCard.billing_date != null || selectedCard.payment_date != null ? (
          <div className='grid grid-cols-2 gap-2 bg-background/95 px-5 py-4 text-xs'>
            <div>
              <p className='text-[11px] font-semibold tracking-[0.08em] text-text-subtle uppercase'>
                Billing date
              </p>
              <p className='mt-0.5 text-sm font-medium text-foreground'>
                {selectedCard.billing_date != null ? `${selectedCard.billing_date}` : 'N/A'}
              </p>
            </div>
            <div>
              <p className='text-[11px] font-semibold tracking-[0.08em] text-text-subtle uppercase'>
                Payment date
              </p>
              <p className='mt-0.5 text-sm font-medium text-foreground'>
                {selectedCard.payment_date != null ? `${selectedCard.payment_date}` : 'N/A'}
              </p>
            </div>
          </div>
        ) : null}
      </article>

      <div className={cn('grid grid-cols-3 gap-2', SURFACE_REVEAL_CLASS)}>
        <Button
          type='button'
          variant='action'
          size='action'
          onClick={() => toggleNumberVisibility()}
          disabled={isDeleting}
          aria-label={showCardNumber ? 'Hide card number' : 'Show card number'}
          aria-pressed={showCardNumber}
          className='min-h-24 flex-col items-start justify-between gap-3 p-3'
        >
          {showCardNumber ? (
            <EyeOff className={cn(responsiveIconSizes.action, 'text-text-subtle')} />
          ) : (
            <Eye className={cn(responsiveIconSizes.action, 'text-text-subtle')} />
          )}
          <span className='whitespace-normal text-left text-xs'>
            {showCardNumber ? 'Hide number' : 'Show number'}
          </span>
        </Button>
        <Button
          type='button'
          variant='action'
          size='action'
          onClick={() => router.push(`/card/${selectedCard.id}/additional`)}
          disabled={isDeleting}
          aria-label='Manage additional card details'
          title='Manage additional card details'
          className='min-h-24 flex-col items-start justify-between gap-3 p-3'
        >
          <SlidersHorizontal className={cn(responsiveIconSizes.action, 'text-text-subtle')} />
          <span className='whitespace-normal text-left text-xs'>Additional details</span>
        </Button>
        <Button
          type='button'
          variant='action'
          size='action'
          onClick={openStatusDialog}
          disabled={isDeleting}
          className='min-h-24 flex-col items-start justify-between gap-3 p-3'
        >
          <Activity className={cn(responsiveIconSizes.action, 'text-text-subtle')} />
          <span className='whitespace-normal text-left text-xs'>Card status</span>
        </Button>
        <DialogActions
          layout='tiles'
          deleteLabel='Archive'
          handleToggleFavorite={() => {
            if (!selectedCard) return;
            toggleFavorite(`card:${selectedCard.id}`);
          }}
          handleEdit={() => {
            if (!selectedCard) return;
            router.push(`/card/${selectedCard.id}`);
          }}
          handleDelete={() => setConfirmDeleteOpen(true)}
          isProcessing={isDeleting}
          isSelectedFavorite={selectedCard && hydrated && isFavorite(`card:${selectedCard.id}`)}
        />
      </div>
    </div>
  );
}
