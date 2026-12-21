import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';
import { type NativeStackNavigationProp } from '@react-navigation/native-stack';

import { type TokenAddress } from '@suite-common/tokens';
import { getNetwork } from '@suite-common/wallet-config';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { getContractAddressForNetworkSymbol, isTestnet } from '@suite-common/wallet-utils';
import { selectHasFirmwareAuthenticityCheckHardFailedForSelectedDevice } from '@suite-native/device';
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
    toTokenCryptoId,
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
    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );
    const isTradingEnabled = useSelector(selectIsTradingEnabled);
    const isBuyEnabled = useSelector(selectIsTradingBuyEnabled);
    const isSwapEnabled = useSelector(selectIsTradingExchangeEnabled);
    const hasFirmwareAuthenticityCheckHardFailed = useSelector(
        selectHasFirmwareAuthenticityCheckHardFailedForSelectedDevice,
    );

    const getTradingPreselection = () => {
        if (!account) {
            return undefined;
        }

        const selectedTradeableAssetCryptoId = tokenContract
            ? toTokenCryptoId(
                  account.symbol,
                  getContractAddressForNetworkSymbol(account.symbol, tokenContract),
              )
            : getNetwork(account.symbol).tradeCryptoId;

        if (!selectedTradeableAssetCryptoId) {
            return undefined;
        }

        return { selectedTradeableAssetCryptoId, selectedReceiveAccountKey: account.key };
    };

    const navigateToTrading = (tradingType: 'buy' | 'exchange') => {
        navigation.popTo(RootStackRoutes.AppTabs, {
            screen: AppTabsRoutes.Trading,
            params: { tradingType, ...getTradingPreselection() },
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

    const canTrade = isTradingEnabled && !!account && !isTestnet(account.symbol);

    return {
        handleBuyPress: canTrade && isBuyEnabled ? handleBuyPress : undefined,
        handleSwapPress: canTrade && isSwapEnabled ? handleSwapPress : undefined,
        handleReceivePress: hasFirmwareAuthenticityCheckHardFailed ? undefined : handleReceivePress,
    };
};
