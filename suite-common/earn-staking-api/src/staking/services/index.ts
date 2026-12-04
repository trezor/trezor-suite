import { Unknown } from '@evolu/common';

import { createHttpClient } from '@suite-common/http-client';

import { getSuiteInfo } from './getSuiteInfo';
import { resilientStakingBatchResponse } from './resilientStakingBatchResponse';
import {
    type AdaPools,
    type EthOrSolStats,
    type EthValidatorsQueue,
    type ReportStakingTxIds,
    type SolRewardsHistory,
    type SolRewardsTotal,
    type StakingBatch,
    type StakingBatchQueryParams,
    type StakingCardanoPoolsQueryParams,
    StakingCardanoPoolsResponse,
    type StakingEthereumValidatorsQueueQueryParams,
    StakingEthereumValidatorsQueueResponse,
    type StakingSolanaRewardsHistoryQueryParams,
    StakingSolanaRewardsHistoryResponse,
    StakingSolanaRewardsTotalResponse,
    StakingStatsResponse,
    StakingTrxStatsResponse,
    type TrxStats,
} from '../../api';
import { earnStakingWorkerBaseUrl } from '../../context';

export const earnHttpClient = createHttpClient({
    fetch: (input, init) => globalThis.fetch(input, init),
})({
    baseUrl: () => earnStakingWorkerBaseUrl.get(),
});

type RequestOptions = { signal?: AbortSignal };

export const getStakingBatch: (
    options?: RequestOptions & { params?: StakingBatchQueryParams },
) => Promise<StakingBatch> = earnHttpClient('/', {
    method: 'GET',
    schema: resilientStakingBatchResponse,
    timeout: 60_000,
});

export const getStakingStats: (
    options: RequestOptions & { routeParams: { networkSymbol: 'eth' | 'sol' } },
) => Promise<EthOrSolStats> = earnHttpClient('/:networkSymbol/stats', {
    method: 'GET',
    schema: StakingStatsResponse,
    timeout: 60_000,
});

export const getTronStakingStats: (options?: RequestOptions) => Promise<TrxStats> = earnHttpClient(
    '/trx/stats',
    {
        method: 'GET',
        schema: StakingTrxStatsResponse,
        timeout: 60_000,
    },
);

export const getEthereumValidatorsQueue: (
    options?: RequestOptions & { params?: StakingEthereumValidatorsQueueQueryParams },
) => Promise<EthValidatorsQueue> = earnHttpClient('/eth/validators-queue', {
    method: 'GET',
    schema: StakingEthereumValidatorsQueueResponse,
    timeout: 60_000,
});

export const getCardanoPools: (
    options?: RequestOptions & { params?: StakingCardanoPoolsQueryParams },
) => Promise<AdaPools> = earnHttpClient('/ada/pools', {
    method: 'GET',
    schema: StakingCardanoPoolsResponse,
    timeout: 60_000,
});

export const getSolanaRewardsHistory: (
    options: RequestOptions & {
        routeParams: { address: string };
        params?: StakingSolanaRewardsHistoryQueryParams;
    },
) => Promise<SolRewardsHistory> = earnHttpClient('/sol/rewards/:address', {
    method: 'GET',
    schema: StakingSolanaRewardsHistoryResponse,
});

export const getSolanaRewardsTotal: (
    options: RequestOptions & { routeParams: { address: string } },
) => Promise<SolRewardsTotal> = earnHttpClient('/sol/rewards/:address/total', {
    method: 'GET',
    schema: StakingSolanaRewardsTotalResponse,
});

const postStakingTxIdsReport: (
    options: RequestOptions & { body: ReportStakingTxIds },
) => Promise<unknown> = earnHttpClient('/report', {
    method: 'POST',
    // The spec declares no response body.
    schema: Unknown,
    timeout: 60_000,
    reject: response => !response.ok,
});

type ReportStakingTxIdsOptions = RequestOptions & { body: Omit<ReportStakingTxIds, 'suite'> };

export const reportStakingTxIds = ({
    body,
    ...options
}: ReportStakingTxIdsOptions): Promise<unknown> =>
    postStakingTxIdsReport({ ...options, body: { ...body, suite: getSuiteInfo() } });
