import { type UseFormReturn } from 'react-hook-form';

import { type StakingOperation, type StakingProductId } from '@suite-common/earn-staking-common';
import { type StakeFormState } from '@suite-common/wallet-types';

import { type BaseStakeContextValues } from '#src/components/earn/forms/StakeFormContext';

export type ClaimFormState = Omit<
    StakeFormState,
    'amountLimits' | 'onCryptoAmountChange' | 'onFiatAmountChange' | 'setMaxOutputId' | 'fiatInput'
>;

export type ClaimContextValues = UseFormReturn<ClaimFormState> &
    BaseStakeContextValues & {
        methods: UseFormReturn<ClaimFormState>;
        productId: StakingProductId | null;
        operation: Extract<StakingOperation, 'claim' | 'withdraw'>;
        canSubmit: boolean;
        isSubmitting: boolean;
        discard: () => void;
    };
