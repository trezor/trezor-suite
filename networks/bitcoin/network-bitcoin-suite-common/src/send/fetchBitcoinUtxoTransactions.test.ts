import type { BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import type { UtxoTransactionsAccount } from '@trezor/network-module-suite-common-types';

import {
    type FetchBitcoinUtxoTransactionsDeps,
    createFetchBitcoinUtxoTransactions,
} from './fetchBitcoinUtxoTransactions';

const ACCOUNT_KEY = 'account-key';
const BITCOIN: BitcoinNetworkSymbol = 'btc';

const createAccount = (
    overrides: Partial<UtxoTransactionsAccount> = {},
): UtxoTransactionsAccount => ({
    symbol: BITCOIN,
    descriptor: 'descriptor',
    utxoTxids: ['txid-1', 'txid-2'],
    isSyncedByTrezorConnect: true,
    ...overrides,
});

type SetupParams = {
    account?: UtxoTransactionsAccount;
    getTransactions?: jest.Mock;
};

const setup = ({ account, getTransactions }: SetupParams) => {
    const fetchedTransactions = [{ txid: 'txid-1' }, { txid: 'txid-2' }];
    const getTransactionsMock =
        getTransactions ??
        jest.fn().mockResolvedValue({ success: true, payload: fetchedTransactions });
    const storeAccountTransactions = jest.fn();

    const fetchBitcoinUtxoTransactions = createFetchBitcoinUtxoTransactions({
        getTrezorBlockchain: () => ({ getTransactions: getTransactionsMock }),
        getUtxoTransactionsAccount: () => account,
        storeAccountTransactions,
    } as unknown as FetchBitcoinUtxoTransactionsDeps);

    return {
        fetchBitcoinUtxoTransactions,
        fetchedTransactions,
        getTransactionsMock,
        storeAccountTransactions,
    };
};

describe('fetchBitcoinUtxoTransactions', () => {
    it('stores and returns the transactions behind the unspent outputs of the account', async () => {
        const {
            fetchBitcoinUtxoTransactions,
            fetchedTransactions,
            getTransactionsMock,
            storeAccountTransactions,
        } = setup({ account: createAccount() });

        const result = await fetchBitcoinUtxoTransactions({ accountKey: ACCOUNT_KEY });

        expect(result).toEqual({ success: true, payload: fetchedTransactions });
        expect(getTransactionsMock).toHaveBeenCalledWith({
            coin: 'btc',
            txs: ['txid-1', 'txid-2'],
            descriptor: 'descriptor',
        });
        expect(storeAccountTransactions).toHaveBeenCalledWith({
            accountKey: ACCOUNT_KEY,
            transactions: fetchedTransactions,
        });
    });

    it('asks the backend for nothing when the account has no unspent outputs', async () => {
        const { fetchBitcoinUtxoTransactions, getTransactionsMock, storeAccountTransactions } =
            setup({
                account: createAccount({ utxoTxids: [] }),
            });

        const result = await fetchBitcoinUtxoTransactions({ accountKey: ACCOUNT_KEY });

        expect(result).toEqual({ success: true, payload: [] });
        expect(getTransactionsMock).not.toHaveBeenCalled();
        expect(storeAccountTransactions).not.toHaveBeenCalled();
    });

    it('keeps the transactions of a coinjoin account as its own backend stored them', async () => {
        const { fetchBitcoinUtxoTransactions, getTransactionsMock, storeAccountTransactions } =
            setup({
                account: createAccount({ isSyncedByTrezorConnect: false }),
            });

        const result = await fetchBitcoinUtxoTransactions({ accountKey: ACCOUNT_KEY });

        expect(result).toEqual({ success: true, payload: [] });
        expect(getTransactionsMock).not.toHaveBeenCalled();
        expect(storeAccountTransactions).not.toHaveBeenCalled();
    });

    it('stores nothing when the picker was closed before the backend answered', async () => {
        const abortController = new AbortController();
        const { fetchBitcoinUtxoTransactions, storeAccountTransactions } = setup({
            account: createAccount(),
        });

        const promise = fetchBitcoinUtxoTransactions({
            accountKey: ACCOUNT_KEY,
            signal: abortController.signal,
        });
        abortController.abort();

        expect(await promise).toEqual({ success: false, error: 'aborted' });
        expect(storeAccountTransactions).not.toHaveBeenCalled();
    });

    it('stores nothing when the backend fails', async () => {
        const { fetchBitcoinUtxoTransactions, storeAccountTransactions } = setup({
            account: createAccount(),
            getTransactions: jest
                .fn()
                .mockResolvedValue({ success: false, error: { message: 'x' } }),
        });

        expect(await fetchBitcoinUtxoTransactions({ accountKey: ACCOUNT_KEY })).toEqual({
            success: false,
            error: 'fetch-failed',
        });
        expect(storeAccountTransactions).not.toHaveBeenCalled();
    });

    it('reports an account that is no longer known', async () => {
        const { fetchBitcoinUtxoTransactions, getTransactionsMock } = setup({});

        expect(await fetchBitcoinUtxoTransactions({ accountKey: ACCOUNT_KEY })).toEqual({
            success: false,
            error: 'account-not-found',
        });
        expect(getTransactionsMock).not.toHaveBeenCalled();
    });
});
