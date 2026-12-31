import { useSelector } from 'react-redux';

import {
    type StakingProductId,
    type StakingRateKind,
    getStakingPositionRate,
} from '@suite-common/earn-staking-common';
import type { AccountKey } from '@suite-common/wallet-types';

import { useStakingProductInfo } from './useStakingProductInfo';
import {
    type StakingDeviceRootState,
    selectDeviceStakingRate,
} from '../state/stakingDeviceSelectors';
import type { StakingRootState } from '../state/stakingReducer';
import { selectStakingPosition, selectStakingProductDescriptor } from '../state/stakingSelectors';

export type UseStakingRateParams = {
    productId: StakingProductId | null;
    accountKey?: AccountKey;
    isStakedBalance?: boolean;
};

export type StakingRateResult = {
    rate: number | null;
    rateKind: StakingRateKind | null;
    isPending: boolean;
};

export const useStakingRate = ({
    productId,
    accountKey,
    isStakedBalance,
}: UseStakingRateParams): StakingRateResult => {
    const { productInfo, isPending } = useStakingProductInfo(productId);

    const rateKind = useSelector((state: StakingRootState) =>
        productId === null
            ? null
            : (selectStakingProductDescriptor(state, productId)?.rateKind ?? null),
    );

    const position = useSelector((state: StakingRootState) =>
        accountKey === undefined || productId === null
            ? null
            : selectStakingPosition(state, accountKey, productId),
    );

    const deviceRate = useSelector((state: StakingDeviceRootState) =>
        isStakedBalance && productId !== null && productInfo !== null
            ? selectDeviceStakingRate(state, productId, productInfo)
            : null,
    );
    const rate = isStakedBalance ? deviceRate : getStakingPositionRate({ position, productInfo });

    return { rate, rateKind, isPending };
};
