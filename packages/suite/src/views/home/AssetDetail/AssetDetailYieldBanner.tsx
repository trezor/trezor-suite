import { AssetSymbol } from '@suite/assets';
import { closeTokenYieldBanner, selectIsTokenYieldBannerClosed } from '@suite/flags';
import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import {
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetNetworkSymbol,
    selectListedWalletAssetTokenDecimals,
    selectListedWalletAssetTokenSymbol,
} from '@suite-common/assets';
import { useYieldVaultApy } from '@suite-common/earn-stablecoin';
import { selectStakeableStakingProductDescriptorBySymbol } from '@suite-common/earn-staking';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { isApyAvailable } from '@suite-common/wallet-utils';
import { Banner } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { PiggyBankIcon, XIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { useReportYieldNavigation } from '#src/components/earn/yield/hooks/useReportYieldNavigation';
import { useFormatApy } from '#src/hooks/earn/useFormatApy';
import { useSelector } from '#src/hooks/suite/useSelector';

type AssetDetailYieldBannerProps = {
    assetKey: WalletAssetKey;
};

export const AssetDetailYieldBanner = ({ assetKey }: AssetDetailYieldBannerProps) => {
    const { dispatch } = useServices(injectDispatch);
    const reportYieldNavigation = useReportYieldNavigation();
    const formatApy = useFormatApy();
    const networkSymbol = useSelector(state =>
        selectListedWalletAssetNetworkSymbol(state, assetKey),
    );
    const contractAddress = useSelector(state =>
        selectListedWalletAssetContractAddress(state, assetKey),
    );
    const tokenSymbol = useSelector(state => selectListedWalletAssetTokenSymbol(state, assetKey));
    const tokenDecimals = useSelector(state =>
        selectListedWalletAssetTokenDecimals(state, assetKey),
    );
    const isOfferedByStakingBanner = useSelector(
        state =>
            networkSymbol !== undefined &&
            contractAddress === undefined &&
            selectStakeableStakingProductDescriptorBySymbol(state, networkSymbol) !== null,
    );
    const bannerKey = `${networkSymbol}-${contractAddress?.toLowerCase() ?? 'native'}`;
    const isBannerClosed = useSelector(state => selectIsTokenYieldBannerClosed(state, bannerKey));
    const apy = useYieldVaultApy({
        symbol: networkSymbol,
        contractAddress,
        tokenSymbol,
        tokenDecimals,
    });

    if (
        networkSymbol === undefined ||
        isOfferedByStakingBanner ||
        isBannerClosed ||
        apy === null ||
        !isApyAvailable(apy)
    ) {
        return null;
    }

    const symbolLabel = (
        <AssetSymbol networkSymbol={networkSymbol} contractAddress={contractAddress} isTruncated />
    );

    const reportBannerAction = (action: 'continue' | 'cancel') =>
        reportYieldNavigation({
            action,
            from: 'asset-detail-banner',
            to: 'earn-dashboard',
            networkSymbol,
        });

    const goToEarn = () => {
        dispatch(gotoThunk({ routeName: 'suite-earn' }));
        reportBannerAction('continue');
    };
    const close = () => {
        dispatch(closeTokenYieldBanner(bannerKey));
        reportBannerAction('cancel');
    };

    return (
        <Banner
            icon={PiggyBankIcon}
            intent="brand"
            title={
                <Translation
                    id="TR_STAKING_BANNER_ETH_EARN_TITLE"
                    values={{ apy: formatApy(apy), displaySymbol: symbolLabel }}
                />
            }
            description={
                <Translation
                    id="TR_EARN_TOKEN_YIELD_BANNER_TEXT"
                    values={{ displaySymbol: symbolLabel }}
                />
            }
            rightContent={
                <>
                    <Banner.Button onClick={goToEarn}>
                        <Translation id="TR_STAKING_BANNER_ETH_EARN_BUTTON" />
                    </Banner.Button>
                    <Banner.IconButton
                        priority="secondary"
                        icon={XIcon}
                        onClick={close}
                        tooltip={{ content: <Translation id="TR_DISMISS" /> }}
                    />
                </>
            }
            data-testid="@asset-detail/yield-banner"
        />
    );
};
