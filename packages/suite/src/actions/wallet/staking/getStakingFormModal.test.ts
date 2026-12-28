import { type StakingOperation } from '@suite-common/earn-staking-common';
import { type UserContextPayload } from '@suite-common/suite-types';
import { EarnFlow } from '@suite-common/suite-types/src/staking';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getStakingFormModal } from './getStakingFormModal';

const account = mockWalletAccount({ symbol: asNetworkSymbol('eth') });

describe('getStakingFormModal', () => {
    it.each<[StakingOperation, UserContextPayload]>([
        ['stake', { type: 'stake', flow: EarnFlow.Stake, account }],
        ['unstake', { type: 'unstake', accountKey: account.key }],
        ['withdraw', { type: 'claim', account }],
        ['claim', { type: 'claim', account }],
        ['vote', { type: 'change-delegate', account }],
        ['redelegate', { type: 'change-delegate', account }],
    ])('returns a %s to its form modal', (operation, modal) => {
        expect(getStakingFormModal({ operation, options: {} }, account)).toEqual(modal);
    });

    it.each<StakingOperation>(['stake', 'unstake', 'withdraw', 'claim', 'vote'])(
        'returns a Tron %s to no modal, since its form is a page',
        operation => {
            const tronAccount = mockWalletAccount({ symbol: asNetworkSymbol('trx') });

            expect(getStakingFormModal({ operation, options: {} }, tronAccount)).toBeNull();
        },
    );

    it('returns a stake to its form in the flow it was submitted from', () => {
        expect(
            getStakingFormModal(
                { operation: 'stake', options: {} },
                account,
                EarnFlow.UpdateProvider,
            ),
        ).toEqual({ type: 'stake', flow: EarnFlow.UpdateProvider, account });
    });

    it.each<[StakingOperation, UserContextPayload['type']]>([
        ['stake', 'stake'],
        ['vote', 'change-delegate'],
    ])('returns a %s with the vote its plan was made for', (operation, type) => {
        const options = { drep: 'drep_always_abstain' };

        expect(getStakingFormModal({ operation, options }, account)).toEqual(
            expect.objectContaining({ type, drep: 'drep_always_abstain' }),
        );
    });
});
