import { useSelector } from 'react-redux';

import { type RouteProp, useRoute } from '@react-navigation/native';

import {
    type AssetTableState,
    selectWalletAssetHiddenReason,
    selectWalletAssetKey,
} from '@suite-common/assets';
import { type DeviceKey } from '@suite-common/suite-types';
import {
    DefinitionType,
    type TokenDefinitionsRootState,
    TokenManagementAction,
    selectAreCoinDefinitionsLoaded,
    tokenDefinitionsActions,
} from '@suite-common/token-definitions';
import { AssetSymbol } from '@suite-native/assets';
import { BannerFull } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { type AssetsStackParamList, type AssetsStackRoutes } from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type AssetDetailHiddenBannerProps = {
    deviceKey: DeviceKey | undefined;
};

export const AssetDetailHiddenBanner = ({ deviceKey }: AssetDetailHiddenBannerProps) => {
    const { networkSymbol, tokenContract } =
        useRoute<RouteProp<AssetsStackParamList, AssetsStackRoutes.AssetDetail>>().params;
    const assetKey = useSelector((state: AssetTableState) =>
        selectWalletAssetKey(state, networkSymbol, tokenContract),
    );
    const hiddenReason = useSelector((state: AssetTableState) =>
        selectWalletAssetHiddenReason(state, assetKey, deviceKey),
    );
    const areCoinDefinitionsLoaded = useSelector((state: TokenDefinitionsRootState) =>
        selectAreCoinDefinitionsLoaded(state, networkSymbol),
    );
    const { dispatch } = useServices(injectDispatch);

    if (tokenContract === undefined || hiddenReason === undefined) {
        return null;
    }

    if (hiddenReason === 'unrecognized') {
        // Until the coin definitions load, every token reads as unrecognized, even a legitimate one.
        if (!areCoinDefinitionsLoaded) {
            return null;
        }

        return (
            <BannerFull
                marginHorizontal="sp20"
                intent="warning"
                title={
                    <Translation id="moduleAssets.assetDetailScreen.hiddenBanner.suspiciousTitle" />
                }
                description={
                    <Translation id="moduleAssets.assetDetailScreen.hiddenBanner.suspiciousDescription" />
                }
                testID="@asset-detail/suspicious-token-banner"
            />
        );
    }

    const showToken = () =>
        dispatch(
            tokenDefinitionsActions.setTokenStatus({
                symbol: networkSymbol,
                contractAddress: tokenContract,
                status: TokenManagementAction.SHOW,
                type: DefinitionType.COIN,
            }),
        );

    return (
        <BannerFull
            marginHorizontal="sp20"
            intent="info"
            iconName="eyeSlash"
            title={<Translation id="moduleAssets.assetDetailScreen.hiddenBanner.hiddenTitle" />}
            description={
                <Translation
                    id="moduleAssets.assetDetailScreen.hiddenBanner.hiddenDescription"
                    values={{
                        asset: (
                            // Nested Text does not inherit the banner's text style.
                            <AssetSymbol
                                isTruncated
                                networkSymbol={networkSymbol}
                                contractAddress={tokenContract}
                                variant="body-sm"
                                color="contentInfo"
                            />
                        ),
                    }}
                />
            }
            primaryButtonLabel={
                <Translation id="moduleAccountManagement.tokenSettings.showToken" />
            }
            primaryButtonProps={{ iconLeft: 'eye' }}
            onPressPrimaryButton={showToken}
            testID="@asset-detail/hidden-token-banner"
        />
    );
};
