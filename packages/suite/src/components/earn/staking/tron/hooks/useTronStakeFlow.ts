import { type TrxStats, useTronStakingStats } from '@suite-common/earn-staking-api';
import { type StakingAmountBounds } from '@suite-common/earn-staking-common';
import { type UseQueryResult } from '@suite-common/react-query';
import { type Account } from '@suite-common/wallet-types';

import { type TronFlow } from '#src/types/earn/tronStakeFlow';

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
    amountBounds: StakingAmountBounds | null;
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

    const { amountBounds } = operation;

    return { account, representatives, form, actions, amountInput, amountBounds, fees };
};
