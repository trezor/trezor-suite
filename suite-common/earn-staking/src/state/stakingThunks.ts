import {
    type GetPositionParams,
    type GetTransactionsParams,
    type StakingPosition,
    type StakingPositionTransaction,
    type StakingProductAdapter,
    type StakingProductId,
    assertStakingPosition,
} from '@suite-common/earn-staking-common';
import type { QueryClientDep } from '@suite-common/react-query';
import {
    type AccountsRootState,
    type TransactionsRootState,
    selectAccountByKey,
    selectAccountTransactions,
    selectAccounts,
} from '@suite-common/wallet-core';
import type { AccountKey } from '@suite-common/wallet-types';
import type { NetworkSymbol } from '@trezor/network-module-types';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import type { StakingDep } from '../stakingServices';
import {
    getCachedStakingAccountData,
    getStakingAccountDataQueryOptions,
} from './stakingAccountDataQuery';
import type { StakingAccountTransactions } from './stakingPositionsReducer';
import {
    getCachedStakingProductInfo,
    getStakingProductInfoQueryOptions,
} from './stakingProductInfoQuery';
import { type StakingRootState, stakingActions } from './stakingReducer';
import {
    selectIsStakingSupportedSymbol,
    selectStakingProductDescriptors,
} from './stakingSelectors';

const STAKING_MODULE_PREFIX = '@suite-common/earn-staking/staking';

const PRODUCT_INFO_MAX_AGE_MS = 5 * 60 * 1000;

// Only the product id and the error's name are logged: the error can carry account values.
const getAdapterPosition = (
    adapter: StakingProductAdapter,
    params: GetPositionParams,
): StakingPosition | null => {
    try {
        return adapter.getPosition(params);
    } catch (error) {
        const reason = error instanceof Error ? error.name : 'unknown error';

        console.warn(`Staking position for ${adapter.descriptor.id} failed: ${reason}`);

        return null;
    }
};

const getAdapterTransactions = (
    adapter: StakingProductAdapter,
    params: GetTransactionsParams,
): readonly StakingPositionTransaction[] => {
    try {
        return adapter.getTransactions(params).transactions;
    } catch (error) {
        const reason = error instanceof Error ? error.name : 'unknown error';

        console.warn(`Staking transactions for ${adapter.descriptor.id} failed: ${reason}`);

        return [];
    }
};

const revalidationTimers = new Map<AccountKey, ReturnType<typeof setTimeout>>();

const MAX_REVALIDATION_DELAY_MS = 2 ** 31 - 1;
const MIN_REVALIDATION_DELAY_MS = 1000;

// What a product reads for an account arrives after an await, so a sync that started earlier can
// finish later; only the latest sync of an account publishes what it read.
const latestPositionsSyncs = new Map<AccountKey, symbol>();

const clearPositionsRevalidation = (accountKey: AccountKey) => {
    const timer = revalidationTimers.get(accountKey);

    if (timer === undefined) return;

    clearTimeout(timer);
    revalidationTimers.delete(accountKey);
};

const getPositionsRevalidateAt = (positions: readonly StakingPosition[]): number | null => {
    const times = positions.flatMap(({ revalidateAt }) =>
        revalidateAt === null ? [] : [revalidateAt],
    );

    if (times.length === 0) return null;

    return Math.min(...times);
};

type SyncStakingPositionsParams = {
    accountKey: AccountKey;
};

export type SyncStakingPositionsThunkState = StakingRootState &
    AccountsRootState &
    TransactionsRootState;

export type SyncStakingPositionsThunkDeps = WithServices<StakingDep & QueryClientDep>;

export const syncStakingPositionsThunk = createThunk<
    void,
    SyncStakingPositionsParams,
    { state: SyncStakingPositionsThunkState; extra: SyncStakingPositionsThunkDeps }
>(
    `${STAKING_MODULE_PREFIX}/syncStakingPositions`,
    async ({ accountKey }, { dispatch, getState, extra }) => {
        clearPositionsRevalidation(accountKey);

        const account = selectAccountByKey(getState(), accountKey);

        if (!account) return;

        const { queryClient, staking } = extra.services;
        const adapters = staking.stakingProductRepository.listBySymbol(account.symbol);

        const syncPositions = () => {
            clearPositionsRevalidation(accountKey);

            const transactions = selectAccountTransactions(getState(), accountKey);

            const positions = adapters.flatMap(adapter => {
                const { id } = adapter.descriptor;
                const accountData = getCachedStakingAccountData(queryClient, accountKey, id);
                const position = getAdapterPosition(adapter, {
                    account,
                    productInfo: getCachedStakingProductInfo(queryClient, id),
                    transactions,
                    ...(accountData && { accountData }),
                });

                if (position === null) return [];

                assertStakingPosition(position);

                return [position];
            });

            // A product reads the history its own contracts wrote, so an account in two products of
            // a network, as Ethereum with Everstake and Lido, keeps one list per product.
            const stakingTransactions: StakingAccountTransactions = {};

            adapters.forEach(adapter => {
                const adapterTransactions = getAdapterTransactions(adapter, { transactions });

                if (adapterTransactions.length > 0) {
                    stakingTransactions[adapter.descriptor.id] = adapterTransactions;
                }
            });

            dispatch(
                stakingActions.positionsSynced({
                    accountKey,
                    positions,
                    transactions: stakingTransactions,
                }),
            );

            const revalidateAt = getPositionsRevalidateAt(positions);

            if (revalidateAt !== null) {
                const delay = Math.min(
                    Math.max(revalidateAt - Date.now(), MIN_REVALIDATION_DELAY_MS),
                    MAX_REVALIDATION_DELAY_MS,
                );

                revalidationTimers.set(
                    accountKey,
                    setTimeout(() => {
                        revalidationTimers.delete(accountKey);
                        dispatch(syncStakingPositionsThunk({ accountKey }));
                    }, delay),
                );
            }
        };

        // What a product reads for the account arrives later than the account itself, so the
        // positions sync at once with the data read last and again when the fresh data is in.
        syncPositions();

        const accountDataQueries = adapters.flatMap(({ descriptor, fetchAccountData }) =>
            fetchAccountData === undefined
                ? []
                : [
                      getStakingAccountDataQueryOptions({
                          account,
                          productId: descriptor.id,
                          fetchAccountData,
                      }),
                  ],
        );

        if (accountDataQueries.length === 0) return;

        const sync = Symbol('positions-sync');
        latestPositionsSyncs.set(accountKey, sync);

        // A read that fails leaves the data read last in place.
        const results = await Promise.allSettled(
            accountDataQueries.map(query => queryClient.query(query)),
        );

        if (
            results.some(({ status }) => status === 'fulfilled') &&
            latestPositionsSyncs.get(accountKey) === sync &&
            selectAccountByKey(getState(), accountKey) === account
        ) {
            syncPositions();
        }
    },
);

type SyncAllStakingPositionsParams = {
    networkSymbol?: NetworkSymbol;
};

export type SyncAllStakingPositionsThunkState = SyncStakingPositionsThunkState;

export type SyncAllStakingPositionsThunkDeps = SyncStakingPositionsThunkDeps;

export const syncAllStakingPositionsThunk = createThunk<
    void,
    SyncAllStakingPositionsParams | undefined,
    { state: SyncAllStakingPositionsThunkState; extra: SyncAllStakingPositionsThunkDeps }
>(`${STAKING_MODULE_PREFIX}/syncAllStakingPositions`, async (params, { dispatch, getState }) => {
    const accounts = selectAccounts(getState()).filter(
        account =>
            (params?.networkSymbol === undefined || account.symbol === params.networkSymbol) &&
            selectIsStakingSupportedSymbol(getState(), account.symbol),
    );

    await Promise.all(
        accounts.map(account => dispatch(syncStakingPositionsThunk({ accountKey: account.key }))),
    );
});

export type RefreshStakingProductInfoParams = {
    force?: boolean;
};

export type RefreshStakingProductInfoThunkState = SyncAllStakingPositionsThunkState;

export type RefreshStakingProductInfoThunkDeps = SyncAllStakingPositionsThunkDeps;

export const refreshStakingProductInfoThunk = createThunk<
    void,
    RefreshStakingProductInfoParams | undefined,
    { state: RefreshStakingProductInfoThunkState; extra: RefreshStakingProductInfoThunkDeps }
>(
    `${STAKING_MODULE_PREFIX}/refreshStakingProductInfo`,
    async (params, { dispatch, getState, extra }) => {
        const { queryClient, staking } = extra.services;

        // Every product serves the promo lists, whatever the enabled networks, testnets included.
        const descriptors = selectStakingProductDescriptors(getState());
        const networkSymbols = [...new Set(descriptors.map(({ networkSymbol }) => networkSymbol))];

        const refreshProductInfo = async (productId: StakingProductId): Promise<boolean> => {
            const previousInfo = getCachedStakingProductInfo(queryClient, productId);

            try {
                await queryClient.query({
                    ...getStakingProductInfoQueryOptions({
                        stakingProductRepository: staking.stakingProductRepository,
                        productId,
                    }),
                    staleTime: params?.force === true ? 0 : PRODUCT_INFO_MAX_AGE_MS,
                });

                return getCachedStakingProductInfo(queryClient, productId) !== previousInfo;
            } catch (error) {
                const message = error instanceof Error ? error.message : 'Unknown error';

                console.warn(`Staking product info for ${productId} failed: ${message}`);

                return false;
            }
        };

        // Each network re-syncs once its own products are refreshed, never waiting for another.
        await Promise.all(
            networkSymbols.map(async networkSymbol => {
                const changes = await Promise.all(
                    descriptors
                        .filter(descriptor => descriptor.networkSymbol === networkSymbol)
                        .map(({ id }) => refreshProductInfo(id)),
                );

                if (changes.some(Boolean)) {
                    await dispatch(syncAllStakingPositionsThunk({ networkSymbol }));
                }
            }),
        );
    },
);
