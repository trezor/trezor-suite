import type { EthOrSolStats, ReportStakingTxIds, SolRewardsHistory, StakingBatch } from '../../api';

export type EthPoolStats = Omit<Extract<EthOrSolStats, { symbol: 'eth' }>, 'symbol'>;

export type SolChainStats = Omit<Extract<EthOrSolStats, { symbol: 'sol' }>, 'symbol'>;

export type StakingBatchDataItem = StakingBatch['data'][number];

export type StakingBatchErrorsItem = StakingBatch['errors'][number];

export type SolRewardsHistoryRewardsItem = SolRewardsHistory['rewards'][number];

export type ReportStakingTxIdsSuite = NonNullable<ReportStakingTxIds['suite']>;
