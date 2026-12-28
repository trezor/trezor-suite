import { toTokenAddress } from '@suite-common/tokens';
import { getNetwork, getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import { type TransactionDisplayKind } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';

import { findTransactionCounterpartyAccount } from '#src/components/wallet/TransactionItem/TransactionSubtitle/findTransactionCounterpartyAccount';
import {
    LARGE_DEMO_WALLET_SIZE,
    type LargeDemoWalletSize,
    createLargeDemoWallet,
} from '#src/support/demoWallet/createLargeDemoWallet';
import { DEMO_WALLET_STATIC_SESSION_ID } from '#src/support/demoWallet/demoWalletDevice';

import {
    type AccountHolding,
    calculateMultichainTotals,
    groupMultichainAccounts,
} from './multichainAccountUtils';
import { getAccountAllocation } from '../account/accountAllocationUtils';
import { type OwnAddress } from '../search/globalSearchTypes';
import {
    type GetAssetNaming,
    aggregateSearchAssets,
    buildSearchGroups,
} from '../search/globalSearchUtils';

// How the work behind Home, an account page, the search and History grows with the wallet. Times
// on a shared machine vary several-fold from run to run, so the limits are of two kinds: a cap
// far above what the work takes today, and how much longer a larger wallet may take than a
// smaller one. Work that walks its input once takes eight times as long for eight times the
// input, or somewhat more once the data outgrows the processor's caches; work that walks it once
// per item takes sixty-four times as long, and fails here.

const ROUNDS = 7;
const PAGE_SIZE = 25;
const SMALL_ACCOUNT_COUNT = 10;
const GROWTH = 8;
// Between the 8 of one pass and the 64 of a pass per item.
const MAX_SLOWDOWN = 30;

// The fastest of several rounds: the rounds a garbage collection or another process slowed down
// say nothing about the code.
const measure = (run: () => unknown) =>
    Math.min(
        ...Array.from({ length: ROUNDS }, () => {
            const start = performance.now();

            run();

            return performance.now() - start;
        }),
    );

const getHoldings = (accounts: readonly Account[]): AccountHolding[] =>
    accounts.flatMap(account => [
        {
            accountKey: account.key,
            networkSymbol: account.symbol,
            contractAddress: undefined,
            cryptoBalance: account.formattedBalance,
            tokenInfo: undefined,
        },
        ...(account.tokens ?? []).map(token => ({
            accountKey: account.key,
            networkSymbol: account.symbol,
            contractAddress: toTokenAddress(token.contract),
            cryptoBalance: token.balance ?? '0',
            tokenInfo: token,
        })),
    ]);

const getAssetNaming: GetAssetNaming = (networkSymbol, token) => {
    const networkName = getNetwork(networkSymbol).name;

    return token === undefined
        ? { name: networkName, symbol: getNetworkDisplaySymbol(networkSymbol), networkName }
        : { name: token.name ?? '', symbol: (token.symbol ?? '').toUpperCase(), networkName };
};

const getAddresses = (account: Account) =>
    account.networkType === 'bitcoin'
        ? [
              ...(account.addresses?.used ?? []),
              ...(account.addresses?.unused ?? []),
              ...(account.addresses?.change ?? []),
          ].map(({ address }) => address)
        : [account.descriptor];

const prepare = (size: Partial<LargeDemoWalletSize> = {}) => {
    const wallet = createLargeDemoWallet({ ...LARGE_DEMO_WALLET_SIZE, ...size });
    const accounts = wallet.accounts.map(({ account }) => account);
    const accountsByKey = new Map(accounts.map(account => [account.key, account]));
    const holdings = getHoldings(accounts);
    const group = () =>
        groupMultichainAccounts({
            deviceState: DEMO_WALLET_STATIC_SESSION_ID,
            accounts,
            holdings,
            preferences: undefined,
            networkOrder: [...new Set(accounts.map(({ symbol }) => symbol))],
            // Any price will do: every asset has one, so every asset takes part in the sorting.
            getRate: (networkSymbol, contractAddress) =>
                contractAddress === undefined ? 100 : networkSymbol.length,
            getWeekAgoRate: () => 2,
        });
    const multichainAccounts = group();
    const aggregate = () => aggregateSearchAssets({ multichainAccounts, getAssetNaming });
    const assets = aggregate();
    const ownAddresses: OwnAddress[] = multichainAccounts.flatMap(multichainAccount =>
        multichainAccount.accountKeys.flatMap(accountKey => {
            const account = accountsByKey.get(accountKey);

            return account === undefined
                ? []
                : getAddresses(account).map(address => ({
                      address,
                      multichainAccountId: multichainAccount.id,
                      networkSymbol: account.symbol,
                  }));
        }),
    );
    const searchAccounts = multichainAccounts.map(account => ({
        multichainAccountId: account.id,
        name: account.name,
        icon: account.icon,
        colour: account.colour,
        fiatValue: account.totals.fiatValue,
    }));
    const search = (query: string) =>
        buildSearchGroups({
            query,
            assets,
            accounts: searchAccounts,
            pages: [],
            actions: [],
            ownAddresses,
            recentSearches: [],
        });
    // One page of History: the Bitcoin rows, whose accounts have the most addresses to look in.
    const page = wallet.accounts
        .filter(({ account }) => account.symbol === 'btc')
        .flatMap(({ account, transactions }) =>
            transactions.map(transaction => ({ accountKey: account.key, transaction })),
        )
        .slice(0, PAGE_SIZE);
    const findMoves = () =>
        page.map(({ accountKey, transaction }) => {
            const kind: TransactionDisplayKind = transaction.type === 'sent' ? 'sent' : 'received';

            return findTransactionCounterpartyAccount({ transaction, kind, accountKey, accounts });
        });

    return {
        accounts,
        holdings,
        multichainAccounts,
        ownAddresses,
        transactionCount: wallet.accounts.reduce(
            (sum, { transactions }) => sum + transactions.length,
            0,
        ),
        group,
        aggregate,
        search,
        findMoves,
    };
};

describe('a large wallet', () => {
    const base = prepare();
    // The same wallet at two sizes, for seeing how the work grows.
    const small = prepare({ accountCount: SMALL_ACCOUNT_COUNT });
    const wide = prepare({ accountCount: SMALL_ACCOUNT_COUNT * GROWTH });
    // Long-used Bitcoin accounts: about 120,000 addresses in the wallet.
    const deep = prepare({ receiveAddressCount: 1_500 });

    it('is as large as it is meant to be', () => {
        const [firstAccount] = base.multichainAccounts;

        expect(base.multichainAccounts).toHaveLength(20);
        expect(new Set(base.accounts.map(({ key }) => key)).size).toBe(base.accounts.length);
        expect(new Set(base.accounts.map(({ symbol }) => symbol)).size).toBe(10);
        expect(firstAccount?.assets.length).toBeGreaterThan(100);
        expect(base.holdings.length).toBeGreaterThan(2_000);
        expect(base.transactionCount).toBeGreaterThan(3_000);
        expect(deep.ownAddresses.length).toBeGreaterThan(100_000);
    });

    it('groups accounts and their assets in one pass over the holdings', () => {
        expect(measure(base.group)).toBeLessThan(250);
        expect(measure(wide.group)).toBeLessThan(Math.max(measure(small.group), 1) * MAX_SLOWDOWN);
    });

    it('adds up the Home total and one account’s allocation in no time', () => {
        const allAssets = base.multichainAccounts.flatMap(({ assets }) => assets);
        const [firstAccount] = base.multichainAccounts;
        const allocationAssets = (firstAccount?.assets ?? []).map(asset => ({
            key: asset.key,
            networkSymbol: asset.networkSymbol,
            contractAddress: asset.contractAddress,
            symbol: asset.tokenSymbol ?? asset.networkSymbol,
            fiatValue: asset.fiatValue,
        }));

        expect(measure(() => calculateMultichainTotals(allAssets))).toBeLessThan(50);
        expect(measure(() => getAccountAllocation(allocationAssets))).toBeLessThan(50);
    });

    it('prepares the search once per pass over the assets', () => {
        expect(measure(base.aggregate)).toBeLessThan(100);
        expect(measure(wide.aggregate)).toBeLessThan(
            Math.max(measure(small.aggregate), 1) * MAX_SLOWDOWN,
        );
    });

    it('answers a keystroke without reading the wallet again', () => {
        expect(base.search('a').flatMap(({ results }) => results).length).toBeGreaterThan(0);
        expect(measure(() => base.search('a'))).toBeLessThan(50);
        expect(measure(() => wide.search('a'))).toBeLessThan(50);
    });

    it('finds an own address without lower-casing every address on every keystroke', () => {
        // The first search prepares the addresses; the keystrokes after it are what is measured.
        base.search('bc1q');
        deep.search('bc1q');

        const assets = deep.search('bc1q').find(({ id }) => id === 'assets')?.results ?? [];

        expect(assets.length).toBeGreaterThan(0);
        // Text that starts thousands of own addresses is found at the first of each account.
        expect(measure(() => deep.search('bc1q'))).toBeLessThan(
            Math.max(
                measure(() => base.search('bc1q')),
                0.5,
            ) * 5,
        );
        // Text no address holds reads them all, once.
        expect(measure(() => deep.search('zzzz'))).toBeLessThan(150);
    });

    it('recognises moves on a page of History without walking every address per row', () => {
        // The first row asks for the index of addresses, which the rows after it share.
        const start = performance.now();
        const found = deep.findMoves().filter(move => move !== undefined);
        const indexing = performance.now() - start;

        expect(found.length).toBeGreaterThan(0);
        expect(indexing).toBeLessThan(1_000);
        // Walking 120,000 addresses for each of the 25 rows takes tens of milliseconds.
        expect(measure(deep.findMoves)).toBeLessThan(4);
    });
});
