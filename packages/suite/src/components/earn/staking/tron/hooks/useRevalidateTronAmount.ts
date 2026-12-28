import { type UseFormReturn } from 'react-hook-form';

import { useValueChangeEffect } from '@trezor/react-utils';

import { type TronStakeFormValues } from './useTronStakeForm';

type UseRevalidateTronAmountParams = {
    methods: UseFormReturn<TronStakeFormValues>;
    limitsKey: string;
};

export const useRevalidateTronAmount = ({
    methods: { getValues, trigger },
    limitsKey,
}: UseRevalidateTronAmountParams) => {
    useValueChangeEffect(limitsKey, () => {
        if (!getValues('amount')) return;

        void trigger(['amount', 'fiatAmount']);
    });
};
