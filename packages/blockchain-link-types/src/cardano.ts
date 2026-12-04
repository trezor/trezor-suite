import {
    Boolean,
    Number,
    String,
    Unknown,
    nullOr,
    object,
    optional,
    record,
    withDefault,
} from '@evolu/common';

export const CardanoDrepInfo = object(
    {
        drep_id: String,
        hex: String,
        amount: String,
        active: Boolean,
        active_epoch: nullOr(Number),
        has_script: Boolean,
    },
    record(String, Unknown),
);

export type CardanoDrepInfo = typeof CardanoDrepInfo.Output;

export const CardanoStakingInfo = object(
    {
        address: String,
        isActive: Boolean,
        rewards: String,
        poolId: nullOr(String),
        drep: withDefault(optional(nullOr(CardanoDrepInfo)), null),
    },
    record(String, Unknown),
);

export type CardanoStakingInfo = typeof CardanoStakingInfo.Output;

export const NON_DELEGATED_CARDANO_STAKING_INFO: CardanoStakingInfo = {
    address: '',
    isActive: false,
    rewards: '0',
    poolId: null,
    drep: null,
};
