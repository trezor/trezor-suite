import { type StakingOperation } from '@suite-common/earn-staking-common';
import { type UserContextPayload } from '@suite-common/suite-types';
import { EarnFlow } from '@suite-common/suite-types/src/staking';
import { type Account } from '@suite-common/wallet-types';
import { exhaustive } from '@trezor/type-utils';

// The form modal a device prompt replaced, which a cancelled or failed signing returns to.
export const getStakingFormModal = (
    operation: StakingOperation,
    account: Account,
): UserContextPayload => {
    switch (operation) {
        case 'stake':
            return { type: 'stake', flow: EarnFlow.Stake, account };
        case 'unstake':
            return { type: 'unstake', accountKey: account.key };
        case 'withdraw':
        case 'claim':
            return { type: 'claim', account };
        case 'vote':
        case 'redelegate':
            return { type: 'change-delegate', account };
        default:
            return exhaustive(operation);
    }
};
