/**
 * @jest-environment jsdom
 */
import {
    createTestCompositionRoot,
    renderHookWithStoreProvider,
    testMocks,
} from '@suite-common/test-utils';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useCardanoStakingActivation } from './useCardanoStakingActivation';
import { transactionsInitialState } from '../../transactions/transactionsReducer';
import { type TransactionsRootState } from '../../transactions/transactionsReducerTypes';

const account = mockWalletAccount({ symbol: asNetworkSymbol('ada') });

const mockConfirmedTransaction = (
    subtype: NonNullable<WalletAccountTransaction['cardanoSpecific']>['subtype'],
    blockHeight: number,
) =>
    testMocks.getWalletTransaction({
        descriptor: account.descriptor,
        deviceState: account.deviceState,
        symbol: account.symbol,
        txid: String(blockHeight),
        blockHeight,
        blockTime: Math.floor(Date.now() / 1000) - (100 - blockHeight) * 20,
        cardanoSpecific: { subtype },
    });

const renderActivation = (transactions: WalletAccountTransaction[]) => {
    const { services } = createTestCompositionRoot<void, TransactionsRootState>({
        preloadedState: {
            wallet: {
                transactions: {
                    ...transactionsInitialState,
                    transactions: { [account.key]: transactions },
                },
            },
        },
    });

    return renderHookWithStoreProvider(
        () => useCardanoStakingActivation({ account, rewards: '0' }),
        {
            services,
        },
    );
};

describe('useCardanoStakingActivation', () => {
    it('shows activation for a recent delegation after an older claim stored first', () => {
        const { result } = renderActivation([
            mockConfirmedTransaction('withdrawal', 90),
            mockConfirmedTransaction('stake_delegation', 100),
        ]);

        expect(result.current).toEqual({ isActivating: true, lastConfirmedStakeType: 'stake' });
    });

    it('keeps activation hidden when a newer claim is stored after an earlier delegation', () => {
        const { result } = renderActivation([
            mockConfirmedTransaction('stake_delegation', 90),
            mockConfirmedTransaction('withdrawal', 100),
        ]);

        expect(result.current).toEqual({ isActivating: false, lastConfirmedStakeType: 'claim' });
    });
});
