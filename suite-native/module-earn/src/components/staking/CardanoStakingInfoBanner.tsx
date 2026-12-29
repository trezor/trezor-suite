import { useSelector } from 'react-redux';

import { type StakingRootState, selectHasStakingAccountWarning } from '@suite-common/earn-staking';
import { selectAccountNetworkSymbol, useAccountsSelector } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { AssetSymbol } from '@suite-native/assets';
import { BannerInline } from '@suite-native/atoms';
import { CardanoOutdatedStakingBanner } from '@suite-native/earn';
import { Translation } from '@suite-native/intl';

type CardanoStakingInfoBannerProps = {
    accountKey: AccountKey;
};

export const CardanoStakingInfoBanner = ({ accountKey }: CardanoStakingInfoBannerProps) => {
    const networkSymbol = useAccountsSelector(state =>
        selectAccountNetworkSymbol(state, accountKey),
    );

    const hasOutdatedProvider = useSelector((state: StakingRootState) =>
        selectHasStakingAccountWarning(state, accountKey, 'outdated-provider'),
    );

    if (hasOutdatedProvider) {
        return <CardanoOutdatedStakingBanner />;
    }

    if (!networkSymbol) {
        return null;
    }

    return (
        <BannerInline
            testID="@staking/cardano-desktop-only-banner"
            intent="info"
            title={
                <Translation
                    id="earn.stakingManagementScreen.cardanoDesktopOnlyBanner"
                    values={{
                        displaySymbol: (
                            <AssetSymbol
                                networkSymbol={networkSymbol}
                                variant="body-sm"
                                color="contentInfo"
                            />
                        ),
                    }}
                />
            }
        />
    );
};
