import { String, brand, minLength } from '@evolu/common';

import type { StakingOperation, StakingProductId } from '@suite-common/earn-staking-common';
import type { AccountKey } from '@suite-common/wallet-types';

export const StakingSessionKey = brand('StakingSessionKey', minLength(1)(String));

export type StakingSessionKey = typeof StakingSessionKey.Output;

export type StakingSessionKeyParams = {
    accountKey: AccountKey;
    productId: StakingProductId;
    operation: StakingOperation;
};

export const getStakingSessionKey = ({
    accountKey,
    productId,
    operation,
}: StakingSessionKeyParams): StakingSessionKey =>
    StakingSessionKey.orThrow(`${accountKey}:${productId}:${operation}`);
