'use client';

import { useState, useCallback, useEffect } from 'react';
import { CardNetwork } from '@/models/card';
import { validateCardFormFields, type CardFormFieldErrors } from '@/utils/card/validation';
import { CARD_THEMES } from '@/constants/card/themes';
import { CARD_PATTERNS, CARD_PATTERN_NONE } from '@/constants/card/patterns';

const SESSION_STORAGE_KEY = 'cardCreatorV2State';

/**
 * State interface for card creator v2 form
 */
export interface CardCreatorV2State {
  // Basic info
  cardName: string;
  network: CardNetwork;
  cardNumber: string;

  // Card security
  expiryMonth: number;
  expiryYear: number;
  cvv: string;
  holderName: string;

  // Appearance
  colorName: string;
  patternKey: string;

  // Additional details
  provider?: string;
  billingDate?: number;
  paymentDate?: number;
  isCredit: boolean;
  creditLimit?: number;

  // UI state
  activeZone?: string;
  showMoreDetails: boolean;
  errors: CardFormFieldErrors;
  isLoading?: boolean;
}

export type CardCreatorV2FormData = Pick<
  CardCreatorV2State,
  | 'cardName'
  | 'network'
  | 'cardNumber'
  | 'expiryMonth'
  | 'expiryYear'
  | 'cvv'
  | 'holderName'
  | 'colorName'
  | 'patternKey'
  | 'provider'
  | 'billingDate'
  | 'paymentDate'
  | 'isCredit'
  | 'creditLimit'
>;

export type CardCreatorV2Submission = CardCreatorV2FormData & { tags: string[] };
export type CardCreatorV2Result = { success: true } | { success: false; error: string };

/**
 * Actions interface for card creator v2
 */
export interface CardCreatorV2Actions {
  // Field updates
  updateCardName: (name: string) => void;
  updateNetwork: (network: CardNetwork) => void;
  updateCardNumber: (number: string) => void;
  updateExpiryMonth: (month: number) => void;
  updateExpiryYear: (year: number) => void;
  updateCvv: (cvv: string) => void;
  updateHolderName: (name: string) => void;
  updateColorName: (color: string) => void;
  updatePatternKey: (pattern: string) => void;
  updateProvider: (provider: string) => void;
  updateBillingDate: (date: number | undefined) => void;
  updatePaymentDate: (date: number | undefined) => void;
  updateIsCredit: (isCredit: boolean) => void;
  updateCreditLimit: (limit: number | undefined) => void;

  // UI actions
  setActiveZone: (zone: string | undefined) => void;
  toggleMoreDetails: () => void;

  // Form actions
  validateAll: () => boolean;
  reset: () => void;

  // Data
  getFormData: () => CardCreatorV2FormData;
}

/**
 * Combined type for the hook return value
 */
export type UseCardCreatorV2 = CardCreatorV2State & CardCreatorV2Actions;

const DEFAULT_STATE: CardCreatorV2State = {
  cardName: 'New Card',
  network: CardNetwork.VISA,
  cardNumber: '',
  expiryMonth: 0,
  expiryYear: 0,
  cvv: '',
  holderName: '',
  colorName: CARD_THEMES[0]?.colorName ?? 'Blue Indigo',
  patternKey: CARD_PATTERN_NONE,
  provider: '',
  billingDate: undefined,
  paymentDate: undefined,
  isCredit: false,
  creditLimit: undefined,
  activeZone: undefined,
  showMoreDetails: false,
  errors: {},
  isLoading: false,
};

/**
 * Hook for managing card creator v2 form state and validation
 * Provides complete state management with sessionStorage persistence
 */
export function useCardCreatorV2({
  initialValues,
  persistSession = true,
}: {
  initialValues?: Partial<CardCreatorV2State>;
  persistSession?: boolean;
} = {}): UseCardCreatorV2 {
  const [state, setState] = useState<CardCreatorV2State>(() => ({
    ...DEFAULT_STATE,
    ...initialValues,
    errors: {},
  }));
  const [isHydrated, setIsHydrated] = useState(!persistSession);

  // Restore from sessionStorage on mount
  useEffect(() => {
    if (!persistSession) return;

    const stored = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setState((current) => ({
          ...current,
          ...parsed,
          errors: {}, // Clear errors on restore
        }));
      } catch {
        // Invalid stored state, use defaults
      }
    }
    setIsHydrated(true);
  }, [persistSession]);

  // Persist state to sessionStorage
  useEffect(() => {
    if (!persistSession || !isHydrated) return;

    const toStore = {
      cardName: state.cardName,
      network: state.network,
      cardNumber: state.cardNumber,
      expiryMonth: state.expiryMonth,
      expiryYear: state.expiryYear,
      cvv: state.cvv,
      holderName: state.holderName,
      colorName: state.colorName,
      patternKey: state.patternKey,
      provider: state.provider,
      billingDate: state.billingDate,
      paymentDate: state.paymentDate,
      isCredit: state.isCredit,
      creditLimit: state.creditLimit,
      activeZone: state.activeZone,
      showMoreDetails: state.showMoreDetails,
    };

    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(toStore));
  }, [state, isHydrated, persistSession]);

  const updateField = useCallback(
    <K extends keyof CardCreatorV2State>(
      field: K,
      value: CardCreatorV2State[K],
      errorFields: (keyof CardFormFieldErrors)[],
    ) => {
      setState((current) => {
        const errors = { ...current.errors };
        for (const errorField of errorFields) delete errors[errorField];
        return { ...current, [field]: value, errors };
      });
    },
    [],
  );

  /**
   * Updates card name
   */
  const updateCardName = useCallback((name: string) => {
    updateField('cardName', name, ['card_name']);
  }, [updateField]);

  /**
   * Updates network
   */
  const updateNetwork = useCallback((network: CardNetwork) => {
    setState((current) => ({
      ...current,
      network,
      cvv: '', // Clear CVV when network changes
      errors: {
        ...current.errors,
        network: undefined,
        cvv: undefined,
        number: undefined,
      },
    }));
  }, []);

  /**
   * Updates card number
   */
  const updateCardNumber = useCallback((number: string) => {
    updateField('cardNumber', number, ['number']);
  }, [updateField]);

  /**
   * Updates expiry month
   */
  const updateExpiryMonth = useCallback((month: number) => {
    updateField('expiryMonth', month, ['expiry_month', 'expiry_year']);
  }, [updateField]);

  /**
   * Updates expiry year
   */
  const updateExpiryYear = useCallback((year: number) => {
    updateField('expiryYear', year, ['expiry_year']);
  }, [updateField]);

  /**
   * Updates CVV
   */
  const updateCvv = useCallback((cvv: string) => {
    updateField('cvv', cvv, ['cvv']);
  }, [updateField]);

  /**
   * Updates holder name
   */
  const updateHolderName = useCallback((name: string) => {
    updateField('holderName', name, ['holder_name']);
  }, [updateField]);

  /**
   * Updates color name
   */
  const updateColorName = useCallback((color: string) => {
    setState((current) => ({
      ...current,
      colorName: color,
    }));
  }, []);

  /**
   * Updates pattern key
   */
  const updatePatternKey = useCallback((pattern: string) => {
    setState((current) => ({
      ...current,
      patternKey: pattern,
    }));
  }, []);

  /**
   * Updates provider
   */
  const updateProvider = useCallback((provider: string) => {
    updateField('provider', provider, ['provider']);
  }, [updateField]);

  /**
   * Updates billing date
   */
  const updateBillingDate = useCallback((date: number | undefined) => {
    updateField('billingDate', date, ['billing_date']);
  }, [updateField]);

  /**
   * Updates payment date
   */
  const updatePaymentDate = useCallback((date: number | undefined) => {
    updateField('paymentDate', date, ['payment_date']);
  }, [updateField]);

  /**
   * Updates is credit flag
   */
  const updateIsCredit = useCallback((isCredit: boolean) => {
    setState((current) => ({
      ...current,
      isCredit,
      creditLimit: isCredit ? current.creditLimit : undefined,
      errors: {
        ...current.errors,
        credit_limit: undefined,
      },
    }));
  }, []);

  /**
   * Updates credit limit
   */
  const updateCreditLimit = useCallback((limit: number | undefined) => {
    updateField('creditLimit', limit, ['credit_limit']);
  }, [updateField]);

  /**
   * Sets active zone for UI editing
   */
  const setActiveZone = useCallback((zone: string | undefined) => {
    setState((current) => ({
      ...current,
      activeZone: zone,
    }));
  }, []);

  /**
   * Toggles more details panel
   */
  const toggleMoreDetails = useCallback(() => {
    setState((current) => ({
      ...current,
      showMoreDetails: !current.showMoreDetails,
    }));
  }, []);

  /**
   * Validates all fields and returns true if valid
   */
  const validateAll = useCallback((): boolean => {
    const errors = validateCardFormFields({
      cardName: state.cardName.trim(),
      network: state.network,
      number: state.cardNumber,
      expiryMonth: state.expiryMonth,
      expiryYearRaw: String(state.expiryYear),
      cvv: state.cvv,
      holderName: state.holderName.trim(),
      cardType: state.isCredit ? 'credit' : 'debit',
      provider: (state.provider ?? '').trim(),
      creditLimitRaw: String(state.creditLimit ?? ''),
      billingDateRaw: String(state.billingDate ?? ''),
      paymentDateRaw: String(state.paymentDate ?? ''),
      skipCardNumberValidation:
        initialValues?.cardNumber !== undefined &&
        state.cardNumber.replace(/\D/g, '') === initialValues.cardNumber.replace(/\D/g, ''),
    });

    setState((current) => ({
      ...current,
      errors,
    }));

    return Object.keys(errors).length === 0;
  }, [state, initialValues?.cardNumber]);

  /**
   * Resets form to default state and clears sessionStorage
   */
  const reset = useCallback(() => {
    setState(DEFAULT_STATE);
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  }, []);

  /**
   * Returns form data ready for submission
   */
  const getFormData = useCallback((): CardCreatorV2FormData => {
    return {
      cardName: state.cardName,
      network: state.network,
      cardNumber: state.cardNumber,
      expiryMonth: state.expiryMonth,
      expiryYear: state.expiryYear,
      cvv: state.cvv,
      holderName: state.holderName,
      colorName: state.colorName,
      patternKey: state.patternKey,
      provider: state.provider,
      billingDate: state.billingDate,
      paymentDate: state.paymentDate,
      isCredit: state.isCredit,
      creditLimit: state.creditLimit,
    };
  }, [state.cardName, state.network, state.cardNumber, state.expiryMonth, state.expiryYear, state.cvv, state.holderName, state.colorName, state.patternKey, state.provider, state.billingDate, state.paymentDate, state.isCredit, state.creditLimit]);

  return {
    // State
    ...state,

    // Actions
    updateCardName,
    updateNetwork,
    updateCardNumber,
    updateExpiryMonth,
    updateExpiryYear,
    updateCvv,
    updateHolderName,
    updateColorName,
    updatePatternKey,
    updateProvider,
    updateBillingDate,
    updatePaymentDate,
    updateIsCredit,
    updateCreditLimit,
    setActiveZone,
    toggleMoreDetails,
    validateAll,
    reset,
    getFormData,
  };
}
