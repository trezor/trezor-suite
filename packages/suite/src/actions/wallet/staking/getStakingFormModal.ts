import {
    CARDANO_DREP_OPTION_KEY,
    type StakingOperation,
    type StakingOperationOptions,
} from '@suite-common/earn-staking-common';
import { type UserContextPayload } from '@suite-common/suite-types';
import { EarnFlow, type StakeModalFlow } from '@suite-common/suite-types/src/staking';
import { type Account } from '@suite-common/wallet-types';
import { exhaustive } from '@trezor/type-utils';

type StakingFormPlan = {
    operation: StakingOperation;
    options: StakingOperationOptions;
};

// The form modal a device prompt replaced, which a cancelled or failed signing returns to with
// the vote the user chose in it, and the stake form in the flow it was opened in. None for Tron,
// whose forms are pages that stay where they are under a prompt.
export const getStakingFormModal = (
    { operation, options }: StakingFormPlan,
    account: Account,
    stakeFlow: StakeModalFlow = EarnFlow.Stake,
): UserContextPayload | null => {
    if (account.networkType === 'tron') return null;

    const drep = options[CARDANO_DREP_OPTION_KEY];
    const vote = typeof drep === 'string' ? { drep } : {};

    switch (operation) {
        case 'stake':
            return { type: 'stake', flow: stakeFlow, account, ...vote };
        case 'unstake':
            return { type: 'unstake', accountKey: account.key };
        case 'withdraw':
        case 'claim':
            return { type: 'claim', account };
        case 'vote':
        case 'redelegate':
            return { type: 'change-delegate', account, ...vote };
        default:
            return exhaustive(operation);
    }
};
