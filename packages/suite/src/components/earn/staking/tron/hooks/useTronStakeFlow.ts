import { useEffect } from 'react';

import { type TrxStats, useTronStakingStats } from '@suite-common/earn-staking-api';
import { type UseQueryResult } from '@suite-common/react-query';
import { type DeviceKey } from '@suite-common/suite-types';
import { type TronFlow, tronStakeActions } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useTronAmountInput } from './useTronAmountInput';
import { type TronStakeActions, useTronStakeActions } from './useTronStakeActions';
import { useTronStakeFees } from './useTronStakeFees';
import { useTronStakeForm } from './useTronStakeForm';
import { useTronStakePendingTransactionTracking } from './useTronStakePendingTransactionTracking';

export interface TronStakeContextValues {
    account: Account;
    deviceKey: DeviceKey | undefined;
    representatives: UseQueryResult<TrxStats>;
    form: ReturnType<typeof useTronStakeForm>;
    actions: TronStakeActions;
    amountInput: ReturnType<typeof useTronAmountInput>;
    fees: ReturnType<typeof useTronStakeFees>;
}

interface UseTronStakeFlowProps {
    account: Account;
    deviceKey: DeviceKey | undefined;
    flow: TronFlow;
}

export const useTronStakeFlow = ({
    account,
    deviceKey,
    flow,
}: UseTronStakeFlowProps): TronStakeContextValues => {
    const { dispatch } = useServices(injectDispatch);
    const { stats } = useTronStakingStats();

    const form = useTronStakeForm({ account, flow });
    const actions = useTronStakeActions({ account, deviceKey, form, flow });
    const fees = useTronStakeFees({ account, form, step: actions.step });

    const { methods } = form;

    const amountInput = useTronAmountInput({ account, methods });

    useTronStakePendingTransactionTracking({ account, flow });

    useEffect(
        () => () => {
            if (actions.step === 'complete') {
                dispatch(tronStakeActions.reset({ accountKey: account.key, flow }));
            }
        },
        [account.key, flow, actions.step, dispatch],
    );

    return {
        account,
        deviceKey,
        representatives: stats,
        form,
        actions,
        amountInput,
        fees,
    };
};
