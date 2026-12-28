import type { FormState as ReactHookFormState, UseFormReturn } from 'react-hook-form';

import type { AmountLimitProps } from '@suite/amount';
import type { StakingProductId } from '@suite-common/earn-staking-common';
import type { VotingDelegationOption } from '@suite-common/wallet-core';
import type {
    Account,
    FeeInfo,
    Rate,
    StakeFormState,
    StakingLimits,
} from '@suite-common/wallet-types';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import type { FeeLevel } from '@trezor/connect';
import type { Network, PrecomposedLevels } from '@trezor/network-module-suite-common-types';

export interface BaseStakeContextValues {
    account: Account;
    network: Network;
    baseCurrencyCode: BaseCurrencyCode;
    composedLevels?: PrecomposedLevels;
    productId: StakingProductId | null;
    hasComposeError: boolean;
    retryPreparation: () => void;
    isComposing: boolean;
    clearForm: () => void;
    canSubmit: boolean;
    isSubmitting: boolean;
    submit: () => void;
    discard: () => void;
    selectedFee: FeeLevel['label'];
    feeInfo: FeeInfo;
    changeFeeLevel: (level: FeeLevel['label']) => void;
}

export type StakeContextValues = UseFormReturn<StakeFormState> &
    BaseStakeContextValues & {
        methods: UseFormReturn<StakeFormState>;
        formState: ReactHookFormState<StakeFormState>;
        removeDraft: (key: string) => void;
        isDraft: boolean;
        amountLimits?: AmountLimitProps;
        isAmountForWithdrawalWarningShown: boolean;
        isLessAmountForWithdrawalWarningShown: boolean;
        showAdviceBanner: boolean;
        isConfirmModalOpen: boolean;
        stakingLimits: StakingLimits | null;
        onCryptoAmountChange: (amount: string) => void;
        onFiatAmountChange: (amount: string) => void;
        setMax: () => void;
        setRatioAmount: (divisor: number) => void;
        closeConfirmModal: () => void;
        onSubmit: () => void;
        currentRate: Rate | undefined;
        currency?: 'crypto' | 'fiat';
        setCurrency: (currency: 'crypto' | 'fiat') => void;
        isStakingDisabled: boolean;
        votingOption: VotingDelegationOption;
        setVotingOption: (option: VotingDelegationOption) => void;
    };

export type WithdrawalFormState = Omit<StakeFormState, 'setMaxOutputId'>;

export type WithdrawalContextValues = UseFormReturn<WithdrawalFormState> &
    BaseStakeContextValues & {
        methods: UseFormReturn<WithdrawalFormState>;
        formState: ReactHookFormState<StakeFormState>;
        onCryptoAmountChange: (amount: string) => void;
        onFiatAmountChange: (amount: string) => void;
        currentRate: Rate | undefined;
    };
