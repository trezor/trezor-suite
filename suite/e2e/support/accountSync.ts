import { Page, expect } from '@playwright/test';

import type { NetworkSymbol } from '@trezor/network-module-types';

import { step } from './common';

declare global {
    interface Window {
        e2eFinishedAccountSyncs?: Record<string, number>;
    }
}

type ExposedStore = {
    getState: () => { wallet: { blockchain: Record<string, { syncTimeout?: unknown }> } };
    subscribe: (listener: () => void) => void;
};

/**
 * Runs in the page. Every account sync of a network (on a backend connect, a block or its periodic
 * timer) ends by storing a new timer in `wallet.blockchain[symbol].syncTimeout`, so each new timer
 * is one finished sync. Suite exposes the store on start before any backend connects, so the
 * syncs of the start are counted too. The timer `onBlockchainDisconnectThunk` arms when none is set
 * counts too, although it fetches nothing; these scenarios never hit it.
 */
const countFinishedAccountSyncs = () => {
    const finishedSyncs: Record<string, number> = {};
    const lastTimeouts: Record<string, unknown> = {};
    window.e2eFinishedAccountSyncs = finishedSyncs;

    const observe = (store: ExposedStore) => {
        const readTimeouts = () => Object.entries(store.getState().wallet.blockchain);
        readTimeouts().forEach(([symbol, { syncTimeout }]) => {
            lastTimeouts[symbol] = syncTimeout;
        });
        store.subscribe(() => {
            readTimeouts().forEach(([symbol, { syncTimeout }]) => {
                if (syncTimeout === undefined || syncTimeout === lastTimeouts[symbol]) return;
                lastTimeouts[symbol] = syncTimeout;
                finishedSyncs[symbol] = (finishedSyncs[symbol] ?? 0) + 1;
            });
        });
    };

    if (window.store) {
        observe(window.store);

        return;
    }

    let exposedStore: ExposedStore | undefined;
    Object.defineProperty(window, 'store', {
        configurable: true,
        enumerable: true,
        get: () => exposedStore,
        set: (store: ExposedStore | undefined) => {
            if (store && !exposedStore) observe(store);
            exposedStore = store;
        },
    });
};

// Far below the periodic sync interval (60 s on ETH and DOGE).
const QUIET_PERIOD_MS = 2_000;

export class AccountSyncFixture {
    constructor(private readonly page: Page) {}

    /** Counts the account syncs that finish from now on, anew after every page load. */
    @step()
    async startCounting() {
        await this.page.evaluate(countFinishedAccountSyncs);
        await this.page.addInitScript(countFinishedAccountSyncs);
    }

    /** Waits for `count` finished syncs, then a quiet period, so a late extra sync fails the count. */
    @step()
    async waitForFinishedSyncs(symbol: NetworkSymbol, count: number) {
        const readFinishedSyncs = () =>
            this.page.evaluate(
                networkSymbol => window.e2eFinishedAccountSyncs?.[networkSymbol] ?? 0,
                symbol,
            );
        const message = `expected ${count} finished account syncs of ${symbol}`;

        await expect.poll(readFinishedSyncs, { message }).toBeGreaterThanOrEqual(count);
        await this.page.waitForTimeout(QUIET_PERIOD_MS);
        expect(await readFinishedSyncs(), message).toBe(count);
    }
}
