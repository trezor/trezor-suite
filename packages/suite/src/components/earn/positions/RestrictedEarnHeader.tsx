import { Translation } from '@suite/intl';
import { selectRouteName } from '@suite/router';
import { selectVisibleDeviceAccounts } from '@suite-common/wallet-core';
import { Column, Text } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';

import { EarnRegionNotice } from '../common/EarnRegionNotice';
import { EarnYieldClaimRewards } from '../dashboard/yield/EarnYieldClaimRewards';
import { useMerklRewards } from '../yield/claim/hooks/useMerklRewards';

export const RestrictedEarnHeader = () => {
    const routeName = useSelector(selectRouteName);
    const visibleAccounts = useSelector(selectVisibleDeviceAccounts);
    const { merklRewardsQuery, missingRateTickersQuery } = useMerklRewards(visibleAccounts);

    return (
        <Column gap={16}>
            <EarnRegionNotice />
            {(merklRewardsQuery.data.accountsRewards.length > 0 ||
                merklRewardsQuery.isLoadingError) && (
                <EarnYieldClaimRewards
                    rewards={merklRewardsQuery}
                    isFiatRateLoading={missingRateTickersQuery.isLoading}
                />
            )}
            {routeName === 'suite-earn' && (
                <Text typographyStyle="headline-md">
                    <Translation id="TR_EARN_MY_POSITIONS" />
                </Text>
            )}
        </Column>
    );
};
