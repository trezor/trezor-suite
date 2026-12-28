import { type TrxStats, useTronStakingStats } from '@suite-common/earn-staking-api';
import { type UseQueryResult } from '@suite-common/react-query';
import { type TronFlow } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';

import { useTronAmountInput } from './useTronAmountInput';
import { type TronStakeActions, useTronStakeActions } from './useTronStakeActions';
import { useTronStakeFees } from './useTronStakeFees';
import { useTronStakeForm } from './useTronStakeForm';
import { useTronStakeOperation } from './useTronStakeOperation';

export interface TronStakeContextValues {
    account: Account;
    representatives: UseQueryResult<TrxStats>;
    form: ReturnType<typeof useTronStakeForm>;
    actions: TronStakeActions;
    amountInput: ReturnType<typeof useTronAmountInput>;
    fees: ReturnType<typeof useTronStakeFees>;
}

interface UseTronStakeFlowProps {
    account: Account;
    flow: TronFlow;
}

export const useTronStakeFlow = ({
    account,
    flow,
}: UseTronStakeFlowProps): TronStakeContextValues => {
    const { stats: representatives } = useTronStakingStats();

    const form = useTronStakeForm({ account, flow });
    const operation = useTronStakeOperation({ account, flow, form });
    const actions = useTronStakeActions({ account, form, flow, operation });
    const fees = useTronStakeFees({ account, operation });
    const amountInput = useTronAmountInput({ account, methods: form.methods });

    return { account, representatives, form, actions, amountInput, fees };
};
