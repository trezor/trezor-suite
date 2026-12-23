import { mockAccountKey } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    MIN_REFRESH_DURATION_MS,
    type RefreshableAccount,
    refreshAccounts,
    runRefresh,
} from './refreshUtils';

const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');
const SOL = asNetworkSymbol('sol');

const bitcoin: RefreshableAccount = {
    accountKey: mockAccountKey({ symbol: BTC }),
    networkSymbol: BTC,
};
const ethereum: RefreshableAccount = {
    accountKey: mockAccountKey({ symbol: ETH }),
    networkSymbol: ETH,
};
const solana: RefreshableAccount = {
    accountKey: mockAccountKey({ symbol: SOL }),
    networkSymbol: SOL,
};

describe(refreshAccounts.name, () => {
    it('keeps refreshing the other networks when one fails or throws', async () => {
        const refreshed: string[] = [];

        const failedNetworkSymbols = await refreshAccounts({
            accounts: [bitcoin, ethereum, solana],
            refreshAccount: account => {
                if (account.networkSymbol === BTC) {
                    return Promise.reject(new Error('backend down'));
                }

                refreshed.push(account.networkSymbol);

                return Promise.resolve(account.networkSymbol !== ETH);
            },
        });

        expect(refreshed).toEqual(['eth', 'sol']);
        expect(failedNetworkSymbols).toEqual([BTC, ETH]);
    });

    it('names a network once however many of its accounts failed', async () => {
        const failedNetworkSymbols = await refreshAccounts({
            accounts: [
                bitcoin,
                { ...bitcoin, accountKey: mockAccountKey({ symbol: BTC, descriptor: 'second' }) },
            ],
            refreshAccount: () => Promise.resolve(false),
        });

        expect(failedNetworkSymbols).toEqual([BTC]);
    });
});

describe(runRefresh.name, () => {
    const createRun = () => {
        let isRefreshing = false;
        let time = 0;
        const refreshAccount = jest.fn<Promise<boolean>, [RefreshableAccount]>(() =>
            Promise.resolve(true),
        );
        const refreshRates = jest.fn<void, []>();
        const wait = jest.fn<Promise<void>, [number]>(milliseconds => {
            time += milliseconds;

            return Promise.resolve();
        });

        const run = (isOnline = true) =>
            runRefresh({
                accounts: [bitcoin, ethereum],
                refreshAccount,
                getIsRefreshing: () => isRefreshing,
                setIsRefreshing: next => {
                    isRefreshing = next;
                },
                isOnline,
                refreshRates,
                now: () => time,
                wait,
            });

        return { run, refreshAccount, refreshRates, wait, getIsRefreshing: () => isRefreshing };
    };

    it('starts one refresh for ten quick clicks', async () => {
        const { run, refreshAccount, refreshRates, getIsRefreshing } = createRun();

        const outcomes = await Promise.all(Array.from({ length: 10 }, () => run()));

        expect(outcomes.filter(({ status }) => status === 'done')).toHaveLength(1);
        expect(outcomes.filter(({ status }) => status === 'already-running')).toHaveLength(9);
        expect(refreshAccount).toHaveBeenCalledTimes(2);
        expect(refreshRates).toHaveBeenCalledTimes(1);
        expect(getIsRefreshing()).toBe(false);
    });

    it('lasts at least one full turn of the icon', async () => {
        const { run, wait } = createRun();

        await run();

        expect(wait).toHaveBeenCalledWith(MIN_REFRESH_DURATION_MS);
    });

    it('asks no network for anything while offline', async () => {
        const { run, refreshAccount, refreshRates, getIsRefreshing } = createRun();

        expect(await run(false)).toEqual({ status: 'offline' });
        expect(refreshAccount).not.toHaveBeenCalled();
        expect(refreshRates).not.toHaveBeenCalled();
        expect(getIsRefreshing()).toBe(false);
    });

    it('can run again once the previous refresh has finished', async () => {
        const { run } = createRun();

        await run();

        expect(await run()).toEqual({ status: 'done', failedNetworkSymbols: [] });
    });
});
