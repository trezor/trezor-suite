import {
    type StakingAccountData,
    type StakingProductAdapter,
    type StakingProductId,
    stakingAccountDataSchema,
} from '@suite-common/earn-staking-common';
import { type QueryClient, SILENT_QUERY_META, isCancelledError } from '@suite-common/react-query';
import type { Account, AccountKey } from '@suite-common/wallet-types';
import { ScheduleActionTimeoutError, scheduleAction } from '@trezor/utils';
import { z } from '@trezor/zod';

const ACCOUNT_DATA_TIMEOUT_MS = 15_000;

const accountSnapshots = new WeakMap<Account, symbol>();

const getAccountSnapshot = (account: Account) => {
    const snapshot = accountSnapshots.get(account);
    if (snapshot !== undefined) return snapshot;

    const newSnapshot = Symbol();
    accountSnapshots.set(account, newSnapshot);

    return newSnapshot;
};

export const stakingAccountDataKey = (accountKey: AccountKey) => [
    'staking-account-data',
    accountKey,
];

export const getCachedStakingAccountData = (
    queryClient: QueryClient,
    accountKey: AccountKey,
    productId: StakingProductId,
): StakingAccountData | null =>
    queryClient.getQueryData<StakingAccountData>([
        ...stakingAccountDataKey(accountKey),
        productId,
    ]) ?? null;

type RefreshStakingAccountDataParams = {
    account: Account;
    productId: StakingProductId;
    fetchAccountData: NonNullable<StakingProductAdapter['fetchAccountData']>;
};

export const refreshStakingAccountData = async (
    queryClient: QueryClient,
    { account, productId, fetchAccountData }: RefreshStakingAccountDataParams,
): Promise<boolean> => {
    const queryKey = [...stakingAccountDataKey(account.key), productId];
    const accountSnapshot = getAccountSnapshot(account);

    // TanStack cancels synchronously. Start the new read for the same snapshot before yielding.
    void queryClient.cancelQueries({
        queryKey,
        exact: true,
        predicate: query => query.meta?.accountSnapshot !== accountSnapshot,
    });

    const previousData = queryClient.getQueryData<StakingAccountData>(queryKey);
    const isFetching = queryClient.getQueryState(queryKey)?.fetchStatus === 'fetching';

    try {
        // eslint-disable-next-line @tanstack/query/exhaustive-deps -- Reads for older snapshots are cancelled before reusing this key.
        await queryClient.query({
            queryKey,
            queryFn: ({ signal }) =>
                scheduleAction(abortSignal => fetchAccountData({ account, abortSignal }), {
                    signal,
                    timeout: ACCOUNT_DATA_TIMEOUT_MS,
                }).then(data => stakingAccountDataSchema.parse(data)),
            gcTime: Infinity,
            retry: false,
            networkMode: 'always',
            meta: { ...SILENT_QUERY_META, accountSnapshot },
        });

        return (
            !isFetching && queryClient.getQueryData<StakingAccountData>(queryKey) !== previousData
        );
    } catch (error) {
        if (isCancelledError(error)) return false;

        let reason = 'read failed';
        if (error instanceof ScheduleActionTimeoutError) reason = 'read timed out';
        if (error instanceof z.ZodError) reason = 'invalid account data';
        console.warn(`Staking account data for ${productId}: ${reason}`);

        return false;
    }
};
