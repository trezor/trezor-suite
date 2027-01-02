import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { selectIsRegionRestricted } from '@suite/regions';
import { selectRouteName } from '@suite/router';
import {
    selectIsStakingAccountActive,
    selectIsStakingOperationPending,
    selectStakingAccountNotice,
} from '@suite-common/earn-staking';
import { Feature, selectIsFeatureEnabled } from '@suite-common/message-system';
import { type Account } from '@suite-common/wallet-types';
import { Banner } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { goToStakingPositionThunk } from '#src/actions/wallet/stake/goToStakingPositionThunk';
import { useReportStakingNavigation } from '#src/components/earn/staking/useReportStakingNavigation';
import { useSelector } from '#src/hooks/suite/useSelector';

type CardanoNotEarningBannerProps = {
    account: Account;
};

// A Cardano delegation that earns nothing says so on the account overview, and leads to the
// staking position page, which offers the change of the provider.
export const CardanoNotEarningBanner = ({ account }: CardanoNotEarningBannerProps) => {
    const { dispatch } = useServices(injectDispatch);
    const reportStakingNavigation = useReportStakingNavigation();
    const routeName = useSelector(selectRouteName);
    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    const notice = useSelector(state => selectStakingAccountNotice(state, account.key));
    const isStakingActive = useSelector(state => selectIsStakingAccountActive(state, account.key));
    const hasPendingOperation = useSelector(state =>
        selectIsStakingOperationPending(state, account.key),
    );
    const isProviderPromotionEnabled = useSelector(state =>
        selectIsFeatureEnabled(state, Feature.banners.staking.ada.newProvider, true),
    );

    // As on the position page, the remote switch silences only the promotion of the provider.
    const isNotEarning =
        notice?.kind === 'no-stake-pool' ||
        (notice?.kind === 'outdated-provider' && isProviderPromotionEnabled);

    if (
        isRegionRestricted ||
        routeName !== 'wallet-index' ||
        !isNotEarning ||
        !isStakingActive ||
        hasPendingOperation
    ) {
        return null;
    }

    const openStakingPosition = () => {
        reportStakingNavigation('account/banner', account.symbol);
        dispatch(goToStakingPositionThunk({ accountKey: account.key }));
    };

    return (
        <Banner
            icon
            intent="warning"
            data-testid="@wallet/cardano-not-earning-banner"
            title={<Translation id="TR_EARN_STAKING_DETAIL_NOT_EARNING_TITLE" />}
            description={
                <Translation
                    id={
                        notice?.kind === 'outdated-provider'
                            ? 'TR_EARN_STAKING_DETAIL_OUTDATED_PROVIDER_TEXT'
                            : 'TR_EARN_STAKING_DETAIL_NO_STAKE_POOL_TEXT'
                    }
                    values={{ displaySymbol: <AssetSymbol networkSymbol={account.symbol} /> }}
                />
            }
            rightContent={
                <Banner.Button
                    onClick={openStakingPosition}
                    data-testid="@wallet/cardano-not-earning-banner/update-provider-button"
                >
                    <Translation id="TR_EARN_UPDATE_PROVIDER" />
                </Banner.Button>
            }
        />
    );
};
