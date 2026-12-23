import { type RouteProp, useRoute } from '@react-navigation/native';

import { AssetTransactionList } from '@suite-native/assets';
import { isLiquidGlassAvailable } from '@suite-native/atoms';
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
    const actions = <AssetDetailActions />;

    return (
        <AssetDetailAccountsBottomSheetProvider>
            <Screen
                header={<AssetDetailScreenHeader />}
                isScrollable={false}
                noHorizontalPadding
                noBottomPadding={isLiquidGlassAvailable}
                hasBottomInset={!isLiquidGlassAvailable}
                footer={isLiquidGlassAvailable ? undefined : actions}
            >
                <AssetTransactionList
                    networkSymbol={networkSymbol}
                    tokenContract={tokenContract}
                    listHeaderComponent={<AssetDetailHeader />}
                    floatingFooter={isLiquidGlassAvailable ? actions : undefined}
                />
            </Screen>
        </AssetDetailAccountsBottomSheetProvider>
    );
};
