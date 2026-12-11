import {
    type StakingAccountData,
    type StakingPositionAccount,
    type StakingProductAdapter,
    type StakingProductId,
    stakingAccountDataSchema,
} from '@suite-common/earn-staking-common';
import {
    type QueryClient,
    SILENT_QUERY_META,
    commonQueryKeys,
    queryOptions,
} from '@suite-common/react-query';
import type { AccountKey } from '@suite-common/wallet-types';

type StakingAccountDataQueryParams = {
    account: StakingPositionAccount;
    productId: StakingProductId;
    fetchAccountData: NonNullable<StakingProductAdapter['fetchAccountData']>;
};

// Every sync asks the product again, which caches what it reads as it sees fit. The data is kept
// without an end, as the product info is, so a read that fails leaves the last one in place.
export const getStakingAccountDataQueryOptions = ({
    account,
    productId,
    fetchAccountData,
}: StakingAccountDataQueryParams) =>
    // eslint-disable-next-line @tanstack/query/exhaustive-deps -- The key of the account identifies it, and the product its reader.
    queryOptions({
        queryKey: commonQueryKeys.stakingAccountData(account.key, productId),
        queryFn: async (): Promise<StakingAccountData> =>
            stakingAccountDataSchema.parse(await fetchAccountData({ account })),
        staleTime: 0,
        gcTime: Infinity,
        retry: false,
        networkMode: 'always',
        meta: SILENT_QUERY_META,
    });

export const getCachedStakingAccountData = (
    queryClient: QueryClient,
    accountKey: AccountKey,
    productId: StakingProductId,
): StakingAccountData | undefined =>
    queryClient.getQueryData<StakingAccountData>(
        commonQueryKeys.stakingAccountData(accountKey, productId),
    );
