import { useSelector } from 'react-redux';

import { type RouteProp, useRoute } from '@react-navigation/native';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { AssetTransactionList } from '@suite-native/assets';
import {
    type AssetsStackParamList,
    type AssetsStackRoutes,
    Screen,
} from '@suite-native/navigation';

import { AssetDetailAccountsBottomSheetProvider } from '../components/AssetDetailAccountsBottomSheetProvider';
import { AssetDetailActions } from '../components/AssetDetailActions';
import { AssetDetailHeader } from '../components/AssetDetailHeader';
import { AssetDetailScreenHeader } from '../components/AssetDetailScreenHeader';

export const AssetDetailScreen = () => {
    const { networkSymbol, tokenContract } =
        useRoute<RouteProp<AssetsStackParamList, AssetsStackRoutes.AssetDetail>>().params;
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    return (
        <AssetDetailAccountsBottomSheetProvider deviceKey={selectedDeviceKey}>
            <Screen
                header={<AssetDetailScreenHeader deviceKey={selectedDeviceKey} />}
                isScrollable={false}
                noHorizontalPadding
                footer={<AssetDetailActions deviceKey={selectedDeviceKey} />}
            >
                <AssetTransactionList
                    networkSymbol={networkSymbol}
                    tokenContract={tokenContract}
                    deviceKey={selectedDeviceKey}
                    listHeaderComponent={<AssetDetailHeader deviceKey={selectedDeviceKey} />}
                />
            </Screen>
        </AssetDetailAccountsBottomSheetProvider>
    );
};
