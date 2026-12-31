import { useSelector } from 'react-redux';

import { BannerFull } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { useOpenLink } from '@suite-native/link';
import { selectIsRegionRestricted } from '@suite-native/regions';
import { HELP_CENTER_ADA_STAKING_UPDATE_PROVIDER } from '@trezor/urls';

type CardanoOutdatedStakingBannerProps = {
    isPartial?: boolean;
    testID?: string;
};

export const CardanoOutdatedStakingBanner = ({
    isPartial = false,
    testID = '@staking/cardano-not-earning-banner',
}: CardanoOutdatedStakingBannerProps) => {
    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    const openLink = useOpenLink();

    if (isRegionRestricted) {
        return null;
    }

    const handleLearnMorePress = () => {
        openLink(HELP_CENTER_ADA_STAKING_UPDATE_PROVIDER);
    };

    return (
        <BannerFull
            testID={testID}
            intent="warning"
            title={
                <Translation
                    id={
                        isPartial
                            ? 'earn.stakingManagementScreen.cardanoNotEarningBanner.titlePartial'
                            : 'earn.stakingManagementScreen.cardanoNotEarningBanner.title'
                    }
                />
            }
            description={
                <Translation id="earn.stakingManagementScreen.cardanoNotEarningBanner.description" />
            }
            primaryButtonLabel={
                <Translation id="earn.stakingManagementScreen.cardanoNotEarningBanner.button" />
            }
            onPressPrimaryButton={handleLearnMorePress}
        />
    );
};
