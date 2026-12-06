'use client';

import { HeartIcon, Trash2, Pencil } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { responsiveIconSizes } from '../ui/icon-sizes';

type DialogActionsProps = {
  isProcessing?: boolean;
  isSelectedFavorite?: boolean;
  layout?: 'icons' | 'tiles';
  deleteLabel?: string;
  handleToggleFavorite: () => void;
  handleEdit: () => void;
  handleDelete: () => void;
};

export function DialogActions({
  isProcessing = false,
  isSelectedFavorite = false,
  layout = 'icons',
  deleteLabel = 'Delete',
  handleToggleFavorite,
  handleEdit,
  handleDelete,
}: DialogActionsProps) {
  return (
    <>
      <Button
        type='button'
        variant='action'
        size='action'
        onClick={handleToggleFavorite}
        aria-label={isSelectedFavorite ? 'Remove from favorites' : 'Add to favorites'}
        aria-pressed={isSelectedFavorite}
        className={cn(
          layout === 'tiles' && 'min-h-24 flex-col items-start justify-between gap-3 p-3',
        )}
      >
        <HeartIcon
          className={cn(
            responsiveIconSizes.action,
            'text-text-subtle',
            isSelectedFavorite ? 'fill-rose-500 text-rose-500' : '',
          )}
        />
        {layout === 'tiles' && (
          <span className='whitespace-normal text-left text-xs'>Favorite</span>
        )}
      </Button>

      <Button
        type='button'
        variant='action'
        size='action'
        onClick={handleEdit}
        aria-label='Edit'
        className={cn(
          layout === 'tiles' && 'min-h-24 flex-col items-start justify-between gap-3 p-3',
        )}
      >
        <Pencil className={cn(responsiveIconSizes.action, 'text-text-subtle')} />
        {layout === 'tiles' && <span className='whitespace-normal text-left text-xs'>Edit</span>}
      </Button>

      <Button
        type='button'
        variant='action'
        size='action'
        className={cn(
          'justify-start flex-col items-center gap-1',
          layout === 'tiles' && 'min-h-24 items-start justify-between gap-3 p-3',
        )}
        onClick={handleDelete}
        disabled={isProcessing}
        aria-label={layout === 'tiles' ? deleteLabel : undefined}
      >
        <Trash2 className={cn(responsiveIconSizes.action, 'text-text-subtle')} />
        {layout === 'tiles' && (
          <span className='whitespace-normal text-left text-xs'>{deleteLabel}</span>
        )}
      </Button>
    </>
  );
}
