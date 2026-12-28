import { useEffect, useRef } from 'react';
import { type UseFormGetValues, type UseFormTrigger } from 'react-hook-form';

import { FIAT_INPUT, OUTPUT_AMOUNT } from '#src/types/earn/earnFormFields';

import { type WithdrawalFormState } from '../../components/earn/forms/StakeFormContext';

type UseRevalidateAmountOnBalanceChangeParams = {
    stakedBalance: string;
    getValues: UseFormGetValues<WithdrawalFormState>;
    trigger: UseFormTrigger<WithdrawalFormState>;
};

export const useRevalidateAmountOnBalanceChange = ({
    stakedBalance,
    getValues,
    trigger,
}: UseRevalidateAmountOnBalanceChangeParams) => {
    const previousStakedBalanceRef = useRef<string | null>(null);

    useEffect(() => {
        const previousStakedBalance = previousStakedBalanceRef.current;
        previousStakedBalanceRef.current = stakedBalance;

        if (previousStakedBalance === stakedBalance || !getValues(OUTPUT_AMOUNT)) return;

        // Only the active amount input is mounted; triggering both validates it and skips the
        // other. The staking operation composes again on the account update itself.
        void trigger([OUTPUT_AMOUNT, FIAT_INPUT]);
    }, [stakedBalance, getValues, trigger]);
};
