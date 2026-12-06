'use client';

import React, { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CardFace } from '@/components/card/card-face';
import { CardNumberInput } from '@/components/card/card-number-input';
import { CvvOtpInput } from '@/components/card/cvv-otp-input';
import { useCardCreatorV2, type CardCreatorV2State } from '@/hooks/use-card-creator-v2';
import { CARD_NETWORK_FORM_OPTIONS } from '@/utils/card/network';
import { getCardThemes, buildCardAppearance } from '@/utils/card/theme';
import { CARD_PATTERNS } from '@/constants/card/patterns';
import { MONTH_OPTIONS } from '@/constants/card/month-options';
import { getExpectedCvvLength } from '@/utils/card/validation';
import { cn } from '@/lib/utils';
import type { WalletCard } from '@/models/card';

export type QuickAddFormProps = {
  onSubmit: (data: CardCreatorV2State) => Promise<void>;
  isSubmitting?: boolean;
};

/**
 * Builds a WalletCard object from CardCreatorV2State for preview rendering.
 * Uses buildCardAppearance to properly format the color_name with pattern.
 */
function buildPreviewCard(state: CardCreatorV2State): WalletCard {
  const colorWithPattern = buildCardAppearance(state.colorName, state.patternKey);

  return {
    id: 'preview',
    owner_id: null,
    created_at: null,
    card_name: state.cardName,
    holder_name: state.holderName || 'CARDHOLDER',
    network: state.network,
    number: state.cardNumber,
    expiry_month: state.expiryMonth,
    expiry_year: state.expiryYear,
    cvv: state.cvv,
    color_name: colorWithPattern,
    provider: state.provider || null,
    credit_limit: state.creditLimit || null,
    billing_date: state.billingDate || null,
    payment_date: state.paymentDate || null,
    isCredit: state.isCredit,
    status: 'active',
  };
}

/**
 * Gets available year options (current year + 10 years into future)
 */
function getYearOptions(): Array<{ value: number; label: string }> {
  const currentYear = new Date().getFullYear();
  const years: Array<{ value: number; label: string }> = [];

  for (let i = 0; i <= 10; i++) {
    const year = currentYear + i;
    years.push({ value: year, label: String(year) });
  }

  return years;
}

/**
 * Zone section wrapper component for consistent styling
 */
function ZoneSection({
  title,
  children,
  error,
  isActive,
  onClick,
  isRequired = false,
}: {
  title: string;
  children: React.ReactNode;
  error?: string;
  isActive: boolean;
  onClick: () => void;
  isRequired?: boolean;
}) {
  return (
    <div
      className={cn(
        'rounded-lg border-2 p-4 transition-all duration-200',
        isActive
          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
          : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700',
        error && 'border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/20',
        !isActive && 'cursor-pointer',
      )}
    >
      <div
        className={cn(
          'flex items-center justify-between mb-3',
          !isActive && 'cursor-pointer hover:bg-neutral-100 dark:hover:bg-neutral-800/50 p-2 -m-2 rounded',
        )}
        onClick={onClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick();
          }
        }}
      >
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-sm text-neutral-900 dark:text-neutral-100">
            {title}
          </h3>
          {isRequired && <span className="text-red-600 dark:text-red-400">*</span>}
        </div>
        {error && (
          <span className="text-xs font-medium text-red-600 dark:text-red-400">
            {error}
          </span>
        )}
        {!isActive && (
          <ChevronDown className="h-4 w-4 text-neutral-500 ml-2" />
        )}
      </div>
      {children}
    </div>
  );
}

/**
 * QuickAddForm - Simplified card creation form with only essential fields
 *
 * Essential fields (always visible):
 * - Network
 * - Card Number
 * - Card Name
 * - Expiry & CVV
 * - Holder Name
 * - Theme & Pattern
 *
 * Additional fields like billing date, payment date, credit limit
 * should be configured in the edit page.
 *
 * Layout:
 * - Desktop: 2-column grid with form on left, sticky card preview on right
 * - Mobile: Single column with preview on top
 */
export function QuickAddForm({
  onSubmit,
  isSubmitting = false,
}: QuickAddFormProps) {
  const cardForm = useCardCreatorV2();
  const [isFlipped, setIsFlipped] = useState(false);
  const previewCard = useMemo(() => buildPreviewCard(cardForm), [cardForm]);
  const yearOptions = useMemo(() => getYearOptions(), []);
  const themes = useMemo(() => getCardThemes(), []);
  const patterns = useMemo(() => CARD_PATTERNS, []);
  const cvvLength = useMemo(() => getExpectedCvvLength(cardForm.network) ?? 3, [cardForm.network]);

  /**
   * Handles form submission with validation
   */
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!cardForm.validateAll()) {
      return;
    }

    try {
      await onSubmit(cardForm.getFormData());
    } catch (error) {
      console.error('Card creation error:', error);
    }
  };

  const hasErrors = Object.keys(cardForm.errors).length > 0;
  const isFormInvalid = isSubmitting || hasErrors;

  return (
    <form onSubmit={handleSubmit} className="w-full">
      {/* 3D Flip Card Container */}
      <div className="mb-6 h-80 perspective">
        <style>{`
          @keyframes cardFlip {
            to {
              transform: rotateY(180deg);
            }
          }
          .card-container {
            transition: transform 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55);
            transform-style: preserve-3d;
            transform: ${isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)'};
          }
          .card-front,
          .card-back {
            backface-visibility: hidden;
            -webkit-backface-visibility: hidden;
          }
          .card-back {
            transform: rotateY(180deg);
          }
        `}</style>

        <div className="card-container relative w-full h-full">
          {/* Front side - Card Preview */}
          <div className="card-front absolute inset-0">
            <button
              type="button"
              onClick={() => setIsFlipped(true)}
              className={cn(
                'w-full h-full flex items-center justify-center rounded-lg transition-all duration-200',
                'hover:ring-2 hover:ring-neutral-300 dark:hover:ring-neutral-700 hover:ring-offset-2 dark:hover:ring-offset-neutral-950 cursor-pointer',
              )}
            >
              <CardFace
                card={previewCard}
                showCardNumber={true}
                className="w-full max-w-sm"
              />
            </button>
          </div>

          {/* Back side - Color/Pattern Selector */}
          <div className="card-back absolute inset-0 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50 p-6 overflow-y-auto">
            <div className="flex flex-col h-full">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 mb-4">
                Customize Card Design
              </h3>

              {/* Color Theme */}
              <div className="mb-4">
                <label className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 mb-3 block">
                  Color Theme
                </label>
                <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-neutral-300 dark:scrollbar-thumb-neutral-700 scrollbar-track-transparent">
                  {themes.map((theme) => (
                    <button
                      key={theme.colorName}
                      type="button"
                      onClick={() => cardForm.updateColorName(theme.colorName)}
                      className={cn(
                        'h-12 w-12 flex-shrink-0 rounded-lg border-2 transition-all shadow-sm hover:shadow-md overflow-hidden',
                        cardForm.colorName === theme.colorName
                          ? 'border-neutral-900 dark:border-neutral-100 ring-2 ring-blue-500'
                          : 'border-neutral-300 dark:border-neutral-700 hover:border-neutral-400',
                      )}
                      title={theme.colorName}
                    >
                      <div className={cn('w-full h-full', theme.surface)} />
                    </button>
                  ))}
                </div>
              </div>

              {/* Pattern */}
              <div className="mb-4">
                <label className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 mb-3 block">
                  Pattern
                </label>
                <Select
                  value={cardForm.patternKey}
                  onValueChange={(value) => cardForm.updatePatternKey(value)}
                >
                  <SelectTrigger size="sm" className="w-full">
                    <SelectValue placeholder="Select a pattern" />
                  </SelectTrigger>
                  <SelectContent>
                    {patterns.map((pattern) => (
                      <SelectItem key={pattern.key} value={pattern.key}>
                        {pattern.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="mt-auto pt-4">
                <button
                  type="button"
                  onClick={() => setIsFlipped(false)}
                  className="w-full py-2 px-3 rounded-md bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Form zones */}
      <div className="space-y-6">
        {/* Zone 1: Network Selector (Required) */}
        <ZoneSection
          title="Card Network"
          isActive={cardForm.activeZone === 'network'}
          onClick={() =>
            cardForm.setActiveZone(
              cardForm.activeZone === 'network' ? undefined : 'network',
            )
          }
          error={cardForm.errors.network}
          isRequired
        >
          {cardForm.activeZone === 'network' ? (
            <Select
              value={String(cardForm.network)}
              onValueChange={(value) => cardForm.updateNetwork(Number(value))}
            >
              <SelectTrigger size="sm" className="w-full">
                <SelectValue placeholder="Select network" />
              </SelectTrigger>
              <SelectContent>
                {CARD_NETWORK_FORM_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <div className="text-sm text-neutral-600 dark:text-neutral-400">
              {
                CARD_NETWORK_FORM_OPTIONS.find(
                  (opt) => opt.value === String(cardForm.network),
                )?.label
              }
            </div>
          )}
        </ZoneSection>

        {/* Zone 2: Card Number (Required) */}
        <ZoneSection
          title="Card Number"
          isActive={cardForm.activeZone === 'cardNumber'}
          onClick={() =>
            cardForm.setActiveZone(
              cardForm.activeZone === 'cardNumber' ? undefined : 'cardNumber',
            )
          }
          error={cardForm.errors.number}
          isRequired
        >
          {cardForm.activeZone === 'cardNumber' ? (
            <CardNumberInput
              defaultValue={cardForm.cardNumber}
              onChange={cardForm.updateCardNumber}
              network={cardForm.network}
            />
          ) : (
            <div className="text-sm text-neutral-600 dark:text-neutral-400">
              {cardForm.cardNumber
                ? cardForm.cardNumber.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim()
                : 'Enter card number'}
            </div>
          )}
        </ZoneSection>

        {/* Zone 3: Card Name (Required) */}
        <ZoneSection
          title="Card Name"
          isActive={cardForm.activeZone === 'cardName'}
          onClick={() =>
            cardForm.setActiveZone(
              cardForm.activeZone === 'cardName' ? undefined : 'cardName',
            )
          }
          error={cardForm.errors.card_name}
          isRequired
        >
          {cardForm.activeZone === 'cardName' ? (
            <Input
              type="text"
              value={cardForm.cardName}
              onChange={(e) => cardForm.updateCardName(e.target.value)}
              placeholder="e.g., My Business Card"
              maxLength={32}
              autoFocus
              className="text-sm"
            />
          ) : (
            <div className="text-sm text-neutral-600 dark:text-neutral-400">
              {cardForm.cardName || 'No name set'}
            </div>
          )}
        </ZoneSection>

        {/* Zone 4: Expiry & CVV (Required) */}
        <ZoneSection
          title="Expiry & CVV"
          isActive={cardForm.activeZone === 'expiry'}
          onClick={() =>
            cardForm.setActiveZone(
              cardForm.activeZone === 'expiry' ? undefined : 'expiry',
            )
          }
          error={cardForm.errors.expiry_month || cardForm.errors.expiry_year || cardForm.errors.cvv}
          isRequired
        >
          {cardForm.activeZone === 'expiry' ? (
            <div className="space-y-3">
              <div className="flex gap-0">
                <Select
                  value={String(cardForm.expiryMonth || '')}
                  onValueChange={(value) => cardForm.updateExpiryMonth(Number(value))}
                >
                  <SelectTrigger size="sm" className="rounded-r-none">
                    <SelectValue placeholder="MM" />
                  </SelectTrigger>
                  <SelectContent>
                    {MONTH_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={String(opt.value)}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <div className="flex items-center px-2 bg-neutral-100 dark:bg-neutral-900 border-t border-b border-neutral-300 dark:border-neutral-700">
                  <span className="text-sm font-semibold text-neutral-600 dark:text-neutral-400">/</span>
                </div>

                <Select
                  value={String(cardForm.expiryYear || '')}
                  onValueChange={(value) => cardForm.updateExpiryYear(Number(value))}
                >
                  <SelectTrigger size="sm" className="rounded-l-none">
                    <SelectValue placeholder="YY" />
                  </SelectTrigger>
                  <SelectContent>
                    {yearOptions.map((opt) => (
                      <SelectItem key={opt.value} value={String(opt.value)}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <CvvOtpInput
                  defaultValue={cardForm.cvv}
                  onChange={cardForm.updateCvv}
                  length={cvvLength}
                />
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {cvvLength === 4 ? 'Amex requires 4 digits' : '3 digits for other networks'}
                </p>
              </div>
            </div>
          ) : (
            <div className="text-sm text-neutral-600 dark:text-neutral-400">
              {cardForm.expiryMonth > 0 && cardForm.expiryYear > 0
                ? `${String(cardForm.expiryMonth).padStart(2, '0')}/${String(cardForm.expiryYear).slice(-2)}`
                : 'Set expiry date'}
            </div>
          )}
        </ZoneSection>

        {/* Zone 5: Holder Name (Required) */}
        <ZoneSection
          title="Holder Name"
          isActive={cardForm.activeZone === 'holder'}
          onClick={() =>
            cardForm.setActiveZone(
              cardForm.activeZone === 'holder' ? undefined : 'holder',
            )
          }
          error={cardForm.errors.holder_name}
          isRequired
        >
          {cardForm.activeZone === 'holder' ? (
            <Input
              type="text"
              value={cardForm.holderName}
              onChange={(e) => cardForm.updateHolderName(e.target.value)}
              placeholder="JOHN DOE"
              maxLength={26}
              autoFocus
              className="text-sm"
            />
          ) : (
            <div className="text-sm text-neutral-600 dark:text-neutral-400">
              {cardForm.holderName || 'Enter name'}
            </div>
          )}
        </ZoneSection>
      </div>

      {/* Submit button */}
      <div className="mt-8 flex gap-3">
        <Button
          type="submit"
          disabled={isFormInvalid}
          className="min-w-[200px]"
        >
          {isSubmitting ? 'Creating Card...' : 'Create Card'}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => cardForm.reset()}
          disabled={isSubmitting}
        >
          Clear
        </Button>
      </div>
    </form>
  );
}
