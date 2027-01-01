import { act } from 'react';

import { openModal } from '@suite/modal';
import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import {
    type TradingTxRootState,
    initialState as tradingInitialState,
} from '@suite-common/trading';
import { getTxExplorerUrl } from '@suite-common/wallet-config';
import { explorerInitialState, transactionsInitialState } from '@suite-common/wallet-core';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useDetailTxLink } from './useDetailTxLink';

jest.mock('@suite/external-links', () => ({
    useExternalLink: (url?: string) => url,
}));

const ACCOUNT = mockWalletAccount({ symbol: asNetworkSymbol('btc') });
const LOADED_TXID = 'loadedTxid';
const NOT_LOADED_TXID = 'notLoadedTxid';

const renderTxLink = (txId: string, explorer = explorerInitialState) => {
    const wallet: TradingTxRootState['wallet'] = {
        accounts: [ACCOUNT],
        trading: tradingInitialState,
        explorer,
        transactions: {
            ...transactionsInitialState,
            transactions: {
                [ACCOUNT.key]: [
                    { txid: LOADED_TXID, symbol: ACCOUNT.symbol } as WalletAccountTransaction,
                ],
            },
        },
    };
    const { services } = createTestCompositionRoot<void, TradingTxRootState>({
        preloadedState: { wallet },
        reducer: { wallet: (state: TradingTxRootState['wallet'] = wallet) => state },
    });
    const { result } = renderHookWithStoreProvider(() => useDetailTxLink(txId, ACCOUNT.key), {
        services,
    });

    return { result, store: services.store };
};

describe(useDetailTxLink.name, () => {
    it('opens the transaction detail for a transaction the account has loaded', () => {
        const { result, store } = renderTxLink(LOADED_TXID);

        act(() => result.current.onClick?.());

        expect(result.current.href).toBeUndefined();
        expect(store.getActions()).toContainEqual(
            openModal({
                type: 'transaction-detail',
                txid: LOADED_TXID,
                descriptor: ACCOUNT.descriptor,
                symbol: ACCOUNT.symbol,
                deviceState: ACCOUNT.deviceState,
                flow: 'detail',
            }),
        );
    });

    it('links a transaction the account has not loaded to the explorer', () => {
        const { result } = renderTxLink(NOT_LOADED_TXID);

        expect(result.current).toEqual({
            href: getTxExplorerUrl(explorerInitialState[ACCOUNT.symbol]?.default, NOT_LOADED_TXID),
            onClick: undefined,
        });
    });

    it('has no link for a transaction the account has not loaded on a network without an explorer', () => {
        const { result } = renderTxLink(NOT_LOADED_TXID, {});

        expect(result.current).toEqual({ href: undefined, onClick: undefined });
    });
});
