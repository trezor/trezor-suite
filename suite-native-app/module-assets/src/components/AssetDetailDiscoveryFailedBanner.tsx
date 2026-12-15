import { useSelector } from 'react-redux';

import { type RouteProp, useRoute } from '@react-navigation/native';

import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    DiscoveryFailedBanner,
    type NativeAccountsRootState,
    selectHasDeviceAnyFailedAccountForNetworkSymbol,
} from '@suite-native/accounts';
import { Box } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { type AssetsStackParamList, type AssetsStackRoutes } from '@suite-native/navigation';

export const AssetDetailDiscoveryFailedBanner = () => {
    const { networkSymbol } =
        useRoute<RouteProp<AssetsStackParamList, AssetsStackRoutes.AssetDetail>>().params;
    const hasAnyFailedAccount = useSelector((state: NativeAccountsRootState) =>
        selectHasDeviceAnyFailedAccountForNetworkSymbol(
            state,
            networkSymbol,
            selectSelectedDeviceKey(state),
        ),
    );

    if (!hasAnyFailedAccount) {
        return null;
    }

    return (
        <Box paddingHorizontal="sp20">
            <DiscoveryFailedBanner
                title={
                    <Translation id="moduleAssets.assetDetailScreen.discoveryFailedBanner.title" />
                }
                description={
                    <Translation id="moduleAssets.assetDetailScreen.discoveryFailedBanner.description" />
                }
            />
        </Box>
    );
};
