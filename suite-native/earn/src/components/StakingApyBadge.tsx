import { useSelector } from 'react-redux';

import {
    type StakingRootState,
    selectStakingAccountNotice,
    useNetworkStakingRate,
} from '@suite-common/earn-staking';
import { type Account } from '@suite-common/wallet-types';
import { isApyAvailable } from '@suite-common/wallet-utils';
import { HStack, Text } from '@suite-native/atoms';
import { Icon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';
import { selectIsRegionRestricted } from '@suite-native/regions';

import { type TokenYieldRateToken } from '../hooks/useAssetYieldRate';
import { useFormattedEarnRate } from '../hooks/useFormattedEarnRate';

type StakingApyBadgeProps = {
    account: Account;
    token?: TokenYieldRateToken;
};

export const StakingApyBadge = ({ account }: StakingApyBadgeProps) => {
    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    const { rate, rateKind, isPending } = useNetworkStakingRate({
        networkSymbol: account.symbol,
        accountKey: account.key,
    });
    const formattedRate = useFormattedEarnRate(rate);
    const notice = useSelector((state: StakingRootState) =>
        selectStakingAccountNotice(state, account.key),
    );

    if (isRegionRestricted || notice?.kind === 'outdated-provider') return null;

    if (notice?.kind === 'no-stake-pool') {
        return (
            <Text
                variant="body-sm"
                color="contentSecondary"
                testID="@accountList/item/yieldRateBadge"
            >
                <Translation id="earn.zeroApyBadge" />
            </Text>
        );
    }

    // A product without a rate, a testnet, says so once its info is cached.
    if (isPending || rateKind === null) return null;

    if (!isApyAvailable(rate)) {
        return (
            <Text
                variant="body-sm"
                color="contentSecondary"
                testID="@accountList/item/yieldRateBadge"
            >
                {formattedRate}
            </Text>
        );
    }

    return (
        <HStack spacing="sp8" alignItems="center" testID="@accountList/item/yieldRateBadge">
            <Icon name="trendUp" size="medium" color="borderOnDarkBrand" />
            <Text variant="body-sm" color="borderOnDarkBrand">
                <Translation
                    id={rateKind === 'apr' ? 'earn.yieldRateBadge.apr' : 'earn.yieldRateBadge.apy'}
                    values={{ value: formattedRate }}
                />
            </Text>
        </HStack>
    );
};
