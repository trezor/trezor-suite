import { createHttpClient } from '@suite-common/http-client';

import { getSuiteInfo } from './getSuiteInfo';
import {
    reportStakingTxIdsResponse,
    stakingCardanoPoolsResponse,
    stakingEthereumValidatorsQueueResponse,
    stakingSolanaRewardsHistoryResponse,
    stakingSolanaRewardsTotalResponse,
    stakingStatsResponse,
    stakingTrxStatsResponse,
} from '../../api/schemas';
import type {
    AdaPools,
    EthOrSolStats,
    EthValidatorsQueue,
    ReportStakingTxIds,
    SolRewardsHistory,
    SolRewardsTotal,
    StakingCardanoPoolsParams,
    StakingEthereumValidatorsQueueParams,
    StakingSolanaRewardsHistoryParams,
    TrxStats,
} from '../../api/types';
import { earnStakingWorkerBaseUrl } from '../../context';

export const earnHttpClient = createHttpClient({
    fetch: (input, init) => globalThis.fetch(input, init),
})({
    baseUrl: () => earnStakingWorkerBaseUrl.get(),
});

type RequestOptions = { signal?: AbortSignal };
export const getStakingStats: (
    options: RequestOptions & { routeParams: { networkSymbol: 'eth' | 'sol' } },
) => Promise<EthOrSolStats> = earnHttpClient('/:networkSymbol/stats', {
    method: 'GET',
    schema: stakingStatsResponse,
    timeout: 60_000,
});

export const getTronStakingStats: (options?: RequestOptions) => Promise<TrxStats> = earnHttpClient(
    '/trx/stats',
    {
        method: 'GET',
        schema: stakingTrxStatsResponse,
        timeout: 60_000,
    },
);

export const getEthereumValidatorsQueue: (
    options?: RequestOptions & { params?: StakingEthereumValidatorsQueueParams },
) => Promise<EthValidatorsQueue> = earnHttpClient('/eth/validators-queue', {
    method: 'GET',
    schema: stakingEthereumValidatorsQueueResponse,
    timeout: 60_000,
});

export const getCardanoPools: (
    options?: RequestOptions & { params?: StakingCardanoPoolsParams },
) => Promise<AdaPools> = earnHttpClient('/ada/pools', {
    method: 'GET',
    schema: stakingCardanoPoolsResponse,
    timeout: 60_000,
});

export const getSolanaRewardsHistory: (
    options: RequestOptions & {
        routeParams: { address: string };
        params?: StakingSolanaRewardsHistoryParams;
    },
) => Promise<SolRewardsHistory> = earnHttpClient('/sol/rewards/:address', {
    method: 'GET',
    schema: stakingSolanaRewardsHistoryResponse,
});

export const getSolanaRewardsTotal: (
    options: RequestOptions & { routeParams: { address: string } },
) => Promise<SolRewardsTotal> = earnHttpClient('/sol/rewards/:address/total', {
    method: 'GET',
    schema: stakingSolanaRewardsTotalResponse,
});

const postStakingTxIdsReport: (
    options: RequestOptions & { body: ReportStakingTxIds },
) => Promise<unknown> = earnHttpClient('/report', {
    method: 'POST',
    schema: reportStakingTxIdsResponse,
    timeout: 60_000,
    reject: response => !response.ok,
});

type ReportStakingTxIdsOptions = RequestOptions & { body: Omit<ReportStakingTxIds, 'suite'> };

export const reportStakingTxIds = ({
    body,
    ...options
}: ReportStakingTxIdsOptions): Promise<unknown> =>
    postStakingTxIdsReport({ ...options, body: { ...body, suite: getSuiteInfo() } });

export type TronVoteReportResult = { success: true } | { success: false; source: string };

/** Reports a vote's signed txid to the Earn API; a failure names the API it was sent to. */
export type ReportTronVoteTxid = (txid: string) => Promise<TronVoteReportResult>;

// The Tron staking product's one Earn API call, which the app wires into it.
export const reportTronVoteTxid: ReportTronVoteTxid = async txid => {
    try {
        await reportStakingTxIds({ body: { txid, network: 'tron', kind: 'vote' } });

        return { success: true };
    } catch {
        return { success: false, source: await earnStakingWorkerBaseUrl.get() };
    }
};
