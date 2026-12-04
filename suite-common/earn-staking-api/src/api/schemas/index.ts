/**
 * Trezor Earn Staking API
 * OpenAPI spec version: 0.1.0
 */
import {
    Int,
    NonNegativeInt,
    Number,
    String,
    Unknown,
    array,
    greaterThan,
    lessThanOrEqualTo,
    literal,
    nullOr,
    object,
    optional,
    record,
    regex,
    union,
} from '@evolu/common';

// Responses may carry fields that Suite does not read yet.
const ExtraFields = record(String, Unknown);

const StakingNetwork = union('eth', 'sol', 'ada', 'trx');

/**
 * @summary Batch staking snapshot (eth + sol + ada + trx)
 */
export const stakingBatchQueryParams = object({
    networks: optional(union(array(StakingNetwork), String)),
});

const ethereumValidatorsQueueProps = {
    /** Seconds — estimated delay before a validator becomes active. */
    activationTime: optional(Number),
    /** Seconds — estimated delay before a validator is exited. */
    exitTime: optional(Number),
    /** Seconds — withdraw period from beacon chain. */
    withdrawTime: optional(Number),
    /** Seconds — delay before validator is known at beacon chain. */
    addingDelay: optional(Number),
    /** Unix timestamp (seconds) of last upstream refresh. */
    updatedAt: optional(Number),
};

const cardanoPool = object(
    {
        /** Validator APY percentage value from Everstake stats. */
        apy: Number,
        /** Saturation as percentage 0–100 */
        saturation: Number,
        /** Cardano validator address (pool id). */
        id: String,
    },
    ExtraFields,
);

export const stakingTrxStatsResponseItem = object(
    {
        /** SR address in base58check format. */
        address: String,
        /** Human-readable name, e.g. LugaNodes. */
        name: String,
        /** URL of the SR's website. */
        url: String,
        /** Estimated annual yield for voters in percent. */
        apr: Number,
    },
    ExtraFields,
);

export const stakingBatchResponse = object(
    {
        data: array(
            union(
                object(
                    {
                        stats: object(
                            {
                                /** Pool APY as a percentage number (e.g. 3.08). */
                                apy: Number,
                                /** Seconds until next reward payout. */
                                nextRewardPayout: Number,
                            },
                            ExtraFields,
                        ),
                        validators: object(ethereumValidatorsQueueProps, ExtraFields),
                        symbol: literal('eth'),
                    },
                    ExtraFields,
                ),
                object(
                    {
                        /** Solana chain stats. */
                        stats: object(
                            {
                                /** Same as SolChainStats.apy. */
                                apy: Number,
                            },
                            ExtraFields,
                        ),
                        symbol: literal('sol'),
                    },
                    ExtraFields,
                ),
                object({ pools: array(cardanoPool), symbol: literal('ada') }, ExtraFields),
                object(
                    {
                        representatives: array(stakingTrxStatsResponseItem),
                        symbol: literal('trx'),
                    },
                    ExtraFields,
                ),
            ),
        ),
        /** Errors from upstream services. */
        errors: array(
            object(
                {
                    message: String,
                    /** Error code. */
                    code: union(
                        'upstream_validation_error',
                        'upstream_unknown_error',
                        'upstream_geo_blocked',
                    ),
                    /** Network whose upstream request failed. */
                    network: optional(StakingNetwork),
                    data: optional(Unknown),
                },
                ExtraFields,
            ),
        ),
    },
    ExtraFields,
);

/**
 * @summary Pool stats (eth) or chain APY (sol)
 */
export const stakingStatsParams = object({
    networkSymbol: union('eth', 'sol'),
});

export const stakingStatsResponse = union(
    object(
        {
            /** Pool APY as a percentage number (e.g. 3.08). */
            apy: Number,
            /** Seconds until next reward payout. */
            nextRewardPayout: Number,
            symbol: literal('eth'),
        },
        ExtraFields,
    ),
    object(
        {
            /** Chain staking APY from Everstake dashboard (e.g. 2.45). */
            apy: Number,
            symbol: literal('sol'),
        },
        ExtraFields,
    ),
);

/**
 * @summary Validator queue timings (eth only)
 */
export const stakingEthereumValidatorsQueueQueryParams = object({
    /** Unix timestamp (seconds) of the last block time. */
    timestamp: optional(nullOr(Int)),
});

export const stakingEthereumValidatorsQueueResponse = object(
    ethereumValidatorsQueueProps,
    ExtraFields,
);

/**
 * @summary Cardano validator pools sorted by saturation in descending order
 */
export const stakingCardanoPoolsQueryLimitDefault = 10;
export const stakingCardanoPoolsQueryLimitExclusiveMin = 0;
export const stakingCardanoPoolsQueryLimitMax = 1000;

export const stakingCardanoPoolsQueryOffsetDefault = 0;
export const stakingCardanoPoolsQueryOffsetMin = 0;
export const stakingCardanoPoolsQueryOffsetMax = 1000000;

export const stakingCardanoPoolsQueryParams = object({
    /** Max 1000 (default 10). */
    limit: optional(
        lessThanOrEqualTo(stakingCardanoPoolsQueryLimitMax)(
            greaterThan(stakingCardanoPoolsQueryLimitExclusiveMin)(Int),
        ),
    ),
    /** Max 1000000 (default 0). */
    offset: optional(nullOr(lessThanOrEqualTo(stakingCardanoPoolsQueryOffsetMax)(NonNegativeInt))),
});

export const stakingCardanoPoolsResponse = object({ pools: array(cardanoPool) }, ExtraFields);

/**
 * @summary Solana stake rewards history for stake account
 */
export const stakingSolanaRewardsHistoryParams = object({
    /** Solana stake account address (base58) */
    address: String,
});

export const stakingSolanaRewardsHistoryQueryLimitDefault = 10;
export const stakingSolanaRewardsHistoryQueryLimitExclusiveMin = 0;
export const stakingSolanaRewardsHistoryQueryLimitMax = 1000;

export const stakingSolanaRewardsHistoryQueryOffsetDefault = 0;
export const stakingSolanaRewardsHistoryQueryOffsetMin = 0;
export const stakingSolanaRewardsHistoryQueryOffsetMax = 1000000;

export const stakingSolanaRewardsHistoryQueryParams = object({
    /** Max 1000 (default 10). */
    limit: optional(
        lessThanOrEqualTo(stakingSolanaRewardsHistoryQueryLimitMax)(
            greaterThan(stakingSolanaRewardsHistoryQueryLimitExclusiveMin)(Int),
        ),
    ),
    /** Max 1000000 (default 0). */
    offset: optional(
        nullOr(lessThanOrEqualTo(stakingSolanaRewardsHistoryQueryOffsetMax)(NonNegativeInt)),
    ),
});

export const stakingSolanaRewardsHistoryResponse = object(
    {
        /** Paginated reward history rows. */
        rewards: array(
            object(
                {
                    /** Solana epoch index. */
                    epoch: Int,
                    /** Stake account (delegator address). */
                    delegator: String,
                    /** Reward amount in lamports as string. */
                    amount: String,
                    /** Currency symbol. */
                    currency: String,
                    /** ISO 8601 timestamp of the reward. */
                    time: String,
                },
                ExtraFields,
            ),
        ),
        /** Total number of reward history rows. */
        totalCount: Int,
    },
    ExtraFields,
);

/**
 * @summary Solana stake rewards total for stake account
 */
export const stakingSolanaRewardsTotalParams = object({
    /** Stake account (delegator address). */
    address: String,
});

export const stakingSolanaRewardsTotalResponse = object(
    {
        /** Total rewards in lamports as string. */
        total: String,
    },
    ExtraFields,
);

/**
 * @summary Tron Super Representative stats (filtered by partner allowlist)
 */
export const stakingTrxStatsResponse = array(stakingTrxStatsResponseItem);

/**
 * @summary Report staking transaction IDs
 */
export const reportStakingTxIdsBodyTxidRegExp = new RegExp('^[0-9a-f]{64}$');
export const reportStakingTxIdsBodySuiteVersionRegExp = new RegExp('^\\d+\\.\\d+\\.\\d+$');

export const reportStakingTxIdsBody = object({
    txid: regex('StakingTxid', reportStakingTxIdsBodyTxidRegExp)(String),
    network: literal('tron'),
    kind: union('freeze', 'vote'),
    /** Suite build that reports the transaction. */
    suite: optional(
        object({
            version: regex('SuiteVersion', reportStakingTxIdsBodySuiteVersionRegExp)(String),
            platform: union('web', 'desktop', 'mobile'),
            /** `prod` for a codesigned build. */
            build: union('dev', 'prod'),
        }),
    ),
});

export const reportStakingTxIdsResponse = Unknown;
