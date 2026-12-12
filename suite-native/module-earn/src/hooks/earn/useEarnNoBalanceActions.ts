import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';
import { type NativeStackNavigationProp } from '@react-navigation/native-stack';

import { type TokenAddress } from '@suite-common/tokens';
import { type AccountKey } from '@suite-common/wallet-types';
import { isTestnet } from '@suite-common/wallet-utils';
import { selectHasFirmwareAuthenticityCheckHardFailedForSelectedDevice } from '@suite-native/device';
import {
    AppTabsRoutes,
    ReceiveStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
} from '@suite-native/navigation';
import {
    getCryptoId,
    selectIsTradingBuyEnabled,
    selectIsTradingEnabled,
    selectIsTradingExchangeEnabled,
} from '@suite-native/trading-shared';
import { type NetworkSymbol } from '@trezor/network-module-types';

export type EarnNoBalanceAction = 'buy' | 'swap' | 'receive';

type UseEarnNoBalanceActionsParams = {
    accountKey: AccountKey;
    networkSymbol: NetworkSymbol | undefined;
    tokenContract?: TokenAddress;
    onActionPress?: (action: EarnNoBalanceAction) => void;
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export const useEarnNoBalanceActions = ({
    accountKey,
    networkSymbol,
    tokenContract,
    onActionPress,
}: UseEarnNoBalanceActionsParams) => {
    const navigation = useNavigation<NavigationProp>();
    const isTradingEnabled = useSelector(selectIsTradingEnabled);
    const isBuyEnabled = useSelector(selectIsTradingBuyEnabled);
    const isSwapEnabled = useSelector(selectIsTradingExchangeEnabled);
    const hasFirmwareAuthenticityCheckHardFailed = useSelector(
        selectHasFirmwareAuthenticityCheckHardFailedForSelectedDevice,
    );

    const cryptoId =
        networkSymbol && !isTestnet(networkSymbol)
            ? getCryptoId(networkSymbol, tokenContract)
            : undefined;
    const canTrade = isTradingEnabled && !!cryptoId;

    const navigateToTrading = (tradingType: 'buy' | 'exchange') => {
        if (!cryptoId) {
            return;
        }

        navigation.popTo(RootStackRoutes.AppTabs, {
            screen: AppTabsRoutes.Trading,
            params: { tradingType, prefillReceive: { cryptoId, accountKey } },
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
        handleBuyPress: canTrade && isBuyEnabled ? handleBuyPress : undefined,
        handleSwapPress: canTrade && isSwapEnabled ? handleSwapPress : undefined,
        handleReceivePress: hasFirmwareAuthenticityCheckHardFailed ? undefined : handleReceivePress,
    };
};
