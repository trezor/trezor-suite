import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';
import { type NativeStackNavigationProp } from '@react-navigation/native-stack';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { type TokenAddress } from '@suite-common/tokens';
import { type AccountKey } from '@suite-common/wallet-types';
import {
    type NativeDeviceRootState,
    selectHasFirmwareAuthenticityCheckHardFailedByDeviceKey,
} from '@suite-native/device';
import {
    AppTabsRoutes,
    ReceiveStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
} from '@suite-native/navigation';
import {
    selectIsTradingBuyEnabled,
    selectIsTradingEnabled,
    selectIsTradingExchangeEnabled,
} from '@suite-native/trading-shared';

export type EarnNoBalanceAction = 'buy' | 'swap' | 'receive';

type UseEarnNoBalanceActionsParams = {
    accountKey: AccountKey;
    tokenContract?: TokenAddress;
    onActionPress?: (action: EarnNoBalanceAction) => void;
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export const useEarnNoBalanceActions = ({
    accountKey,
    tokenContract,
    onActionPress,
}: UseEarnNoBalanceActionsParams) => {
    const navigation = useNavigation<NavigationProp>();
    const isTradingEnabled = useSelector(selectIsTradingEnabled);
    const isBuyEnabled = useSelector(selectIsTradingBuyEnabled);
    const isSwapEnabled = useSelector(selectIsTradingExchangeEnabled);
    const hasFirmwareAuthenticityCheckHardFailed = useSelector((state: NativeDeviceRootState) =>
        selectHasFirmwareAuthenticityCheckHardFailedByDeviceKey(
            state,
            selectSelectedDeviceKey(state),
        ),
    );

    const navigateToTrading = (tradingType: 'buy' | 'exchange') => {
        navigation.popTo(RootStackRoutes.AppTabs, {
            screen: AppTabsRoutes.Trading,
            params: { tradingType },
        });
    };

    const handleBuyPress = () => {
        onActionPress?.('buy');
        navigateToTrading('buy');
    };

    const handleSwapPress = () => {
        onActionPress?.('swap');
        navigateToTrading('exchange');
    };

    const handleReceivePress = () => {
        onActionPress?.('receive');
        navigation.navigate(RootStackRoutes.ReceiveStack, {
            screen: ReceiveStackRoutes.ReceiveAddress,
            params: {
                accountKey,
                tokenContract,
                closeActionType: 'close',
            },
        });
    };

    return {
        handleBuyPress: isTradingEnabled && isBuyEnabled ? handleBuyPress : undefined,
        handleSwapPress: isTradingEnabled && isSwapEnabled ? handleSwapPress : undefined,
        handleReceivePress: hasFirmwareAuthenticityCheckHardFailed ? undefined : handleReceivePress,
    };
};
