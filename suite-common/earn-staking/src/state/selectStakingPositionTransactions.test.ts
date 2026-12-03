import {
    mockStakingPosition,
    mockStakingProductDescriptor,
} from '@suite-common/earn-staking-common/mocks';
import { testMocks } from '@suite-common/test-utils';
import { accountsInitialState, transactionsInitialState } from '@suite-common/wallet-core';
import { mockAccountKey, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { selectStakingPositionTransactions } from './stakingAccountSelectors';
import { mockStakingState } from '../../mocks';

const eth = mockStakingProductDescriptor();
const account = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const otherAccountKey = mockAccountKey({ descriptor: 'other', symbol: asNetworkSymbol('eth') });

const transaction = (txid: string) =>
    testMocks.getWalletTransaction({
        descriptor: account.descriptor,
        deviceState: account.deviceState,
        symbol: account.symbol,
        txid,
    });

const stake = transaction('0xstake');
const transfer = transaction('0xtransfer');
const unstake = transaction('0xunstake');

const position = mockStakingPosition({
    transactions: [
        { txid: '0xunstake', operation: 'unstake' },
        { txid: '0xstake', operation: 'stake' },
        { txid: '0xmissing', operation: 'claim' },
    ],
});

const state = {
    earn: { staking: mockStakingState({ positions: { [account.key]: [position] } }) },
    wallet: {
        accounts: accountsInitialState,
        transactions: {
            ...transactionsInitialState,
            transactions: { [account.key]: [stake, transfer, unstake] },
        },
    },
};

describe('selectStakingPositionTransactions', () => {
    it('lists the transactions the position names, in the order the account holds them', () => {
        expect(selectStakingPositionTransactions(state, account.key, eth.id)).toEqual([
            stake,
            unstake,
        ]);
    });

    it('keeps the list by reference while nothing changes', () => {
        expect(selectStakingPositionTransactions(state, account.key, eth.id)).toBe(
            selectStakingPositionTransactions(state, account.key, eth.id),
        );
    });

    it('lists one empty list without a position', () => {
        const list = selectStakingPositionTransactions(state, otherAccountKey, eth.id);

        expect(list).toEqual([]);
        expect(
            selectStakingPositionTransactions(
                { ...state, earn: { staking: mockStakingState() } },
                account.key,
                eth.id,
            ),
        ).toBe(list);
    });
});
