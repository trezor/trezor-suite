import { useEffect, useMemo, useReducer, useState } from 'react';
import { useFormState, useWatch } from 'react-hook-form';

import { isFulfilled, isRejected } from '@reduxjs/toolkit';

import { type TronStakeStepId, selectRawNetworkFeeInfo } from '@suite-common/wallet-core';
import { type Account, type AccountKey, type FeeInfo } from '@suite-common/wallet-types';
import { getConvertedOrDefaultFeeInfo } from '@suite-common/wallet-utils';
import { useServices } from '@trezor/dependency-injection';
import { type PrecomposedLevels } from '@trezor/network-module-suite-common-types';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import { type useTronStakeForm } from './useTronStakeForm';
import { getTronStakeFeeLevelsAction } from '../utils/getTronStakeFeeLevelsAction';

interface TronStakeFees {
    feeInfo: FeeInfo;
    composedLevels: PrecomposedLevels | undefined;
    hasError: boolean;
    retry: () => void;
}

interface UseTronStakeFeesProps {
    account: Account;
    form: ReturnType<typeof useTronStakeForm>;
    step: TronStakeStepId;
}

export const useTronStakeFees = ({ account, form, step }: UseTronStakeFeesProps): TronStakeFees => {
    const { dispatch } = useServices(injectDispatch);
    const [amount, resourceType, voteAllocations] = useWatch({
        control: form.methods.control,
        name: ['amount', 'resourceType', 'voteAllocations'],
    });
    const { errors } = useFormState({
        control: form.methods.control,
        name: ['amount', 'fiatAmount'],
    });
    const isAmountStep = step === 'freeze' || step === 'unstake';
    const composeAmount = isAmountStep ? amount : '';
    const composeResourceType = isAmountStep ? resourceType : 'bandwidth';
    const composeVoteAllocations = step === 'vote' ? voteAllocations : undefined;

    const rawFeeInfo = useSelector(state => selectRawNetworkFeeInfo(state, account.symbol));
    const feeInfo = useMemo(
        () =>
            getConvertedOrDefaultFeeInfo({ networkType: account.networkType, feeInfo: rawFeeInfo }),
        [account.networkType, rawFeeInfo],
    );

    const request = useMemo(
        () => ({
            step,
            amount: composeAmount,
            resourceType: composeResourceType,
            voteAllocations: composeVoteAllocations,
        }),
        [step, composeAmount, composeResourceType, composeVoteAllocations],
    );
    const action = useMemo(
        () => getTronStakeFeeLevelsAction({ account, ...request }),
        [account, request],
    );
    const [attempt, retry] = useReducer((previous: number) => previous + 1, 0);
    const [composition, setComposition] = useState<{
        accountKey: AccountKey;
        request: typeof request;
        attempt: number;
        levels: PrecomposedLevels | undefined;
    }>();

    useEffect(() => {
        if (!action) return;

        const estimate = dispatch(action);
        void estimate.then(result => {
            if (isRejected(result) && result.meta.aborted) return;

            setComposition({
                accountKey: account.key,
                request,
                attempt,
                levels: isFulfilled(result) ? result.payload : undefined,
            });
        });

        return () => estimate.abort();
    }, [account.key, action, request, attempt, dispatch]);

    const isCurrent =
        composition?.accountKey === account.key &&
        composition.request === request &&
        composition.attempt === attempt;
    const composedLevels = isCurrent ? composition.levels : undefined;
    const isAmountInvalid = isAmountStep && !!(errors.amount || errors.fiatAmount);
    const hasError = isCurrent && composedLevels === undefined && !isAmountInvalid;

    return { feeInfo, composedLevels, hasError, retry };
};
