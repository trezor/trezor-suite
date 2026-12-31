import { useSelector } from 'react-redux';

import { type RouteProp, useRoute } from '@react-navigation/native';

import {
    type StakingDeviceRootState,
    selectDeviceStakingEarningStatus,
    useNetworkStakingRate,
} from '@suite-common/earn-staking';
import { useFormatters } from '@suite-common/formatters';
import { isApyAvailable } from '@suite-common/wallet-utils';
import { Text } from '@suite-native/atoms';
import { selectHasOutdatedStakingProvider } from '@suite-native/earn';
import { Translation } from '@suite-native/intl';
import type { AssetsStackParamList, AssetsStackRoutes } from '@suite-native/navigation';

export const AssetDetailEarnStakingRate = () => {
    const { networkSymbol } =
        useRoute<RouteProp<AssetsStackParamList, AssetsStackRoutes.AssetDetail>>().params;
    const { rate, rateKind, isPending } = useNetworkStakingRate({ networkSymbol });
    const hasOutdatedStakingProvider = useSelector((state: StakingDeviceRootState) =>
        selectHasOutdatedStakingProvider(state, networkSymbol),
    );
    const earningStatus = useSelector((state: StakingDeviceRootState) =>
        selectDeviceStakingEarningStatus(state, networkSymbol),
    );
    const { PercentageFormatter } = useFormatters();

    // A product without a rate, a testnet, says so once its info is cached.
    if (isPending || rateKind === null) {
        return null;
    }

    if (earningStatus === 'not-earning') {
        return (
            <Text
                variant="body-sm"
                color={hasOutdatedStakingProvider ? 'contentWarning' : 'contentSecondary'}
            >
                <Translation id="earn.zeroApyBadge" />
            </Text>
        );
    }

    const isApr = rateKind === 'apr';
    const isRateKnown = earningStatus !== 'unknown' && rate !== null && isApyAvailable(rate);
    const rateColor = isRateKnown ? 'contentBrand' : 'contentSecondary';

    return (
        <Text variant="body-sm" color={hasOutdatedStakingProvider ? 'contentWarning' : rateColor}>
            {isRateKnown ? (
                <Translation
                    id={isApr ? 'earn.aprPercentage' : 'earn.apyPercentage'}
                    values={{ apy: PercentageFormatter.format(rate) }}
                />
            ) : (
                <Translation id="earn.notAvailableShort" />
            )}
        </Text>
    );
};
