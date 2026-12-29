import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import {
    selectOutdatedStakingProviderExtent,
    useNetworkStakingRate,
} from '@suite-common/earn-staking';
import { Feature, selectIsFeatureEnabled } from '@suite-common/message-system';
import { isApyAvailable } from '@suite-common/wallet-utils';
import { Banner } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { useFormatApy } from '#src/hooks/earn/useFormatApy';
import { useSelector } from '#src/hooks/suite/useSelector';

const ADA = asNetworkSymbol('ada');

export const CardanoOutdatedStakingBanner = () => {
    const { dispatch } = useServices(injectDispatch);
    const formatApyValue = useFormatApy();
    const { rate: apy } = useNetworkStakingRate({ networkSymbol: ADA });
    const isPartial = useSelector(
        state => selectOutdatedStakingProviderExtent(state, ADA) === 'some',
    );

    const isNewProviderBannerEnabled = useSelector(state =>
        selectIsFeatureEnabled(state, Feature.banners.staking.ada.newProvider, true),
    );

    if (!isNewProviderBannerEnabled) {
        return null;
    }

    const noApyMessageId = isPartial
        ? 'TR_EARN_STAKING_ADA_OUTDATED_PARTIAL'
        : 'TR_EARN_STAKING_ADA_OUTDATED_NO_APY';

    return (
        <Banner
            icon
            intent="warning"
            rightContent={
                <Banner.Button
                    onClick={() => dispatch(gotoThunk({ routeName: 'suite-earn' }))}
                    data-testid="@staking/cardano-outdated-banner/update-provider-button"
                >
                    <Translation id="TR_EARN_STAKING_ADA_UPDATE_PROVIDER" />
                </Banner.Button>
            }
            description={
                <span data-testid="@staking/cardano-outdated-banner/paragraph">
                    {!isPartial && isApyAvailable(apy) ? (
                        <Translation
                            id="TR_EARN_STAKING_ADA_OUTDATED"
                            values={{ apy: formatApyValue(apy) }}
                        />
                    ) : (
                        <Translation id={noApyMessageId} />
                    )}
                </span>
            }
        />
    );
};
