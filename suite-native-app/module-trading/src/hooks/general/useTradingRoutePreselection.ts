import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';

import { type TradingType, getUnusedAddressFromAccount } from '@suite-common/trading';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import {
    type AppTabsParamList,
    type AppTabsRoutes,
    type RootStackParamList,
    type TabToStackCompositeNavigationProp,
} from '@suite-native/navigation';
import { getSymbolFromTradeableAsset } from '@suite-native/trading-atoms';
import { tradingActions } from '@suite-native/trading-state';
import { type TradeableAsset } from '@suite-native/trading-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type UseTradingRoutePreselectionProps = {
    assets: TradeableAsset[];
    onAssetSelect: (asset: TradeableAsset) => void;
    tradingType: Exclude<TradingType, 'sell'>;
};

type NavigationProp = TabToStackCompositeNavigationProp<
    AppTabsParamList,
    AppTabsRoutes.Trading,
    RootStackParamList
>;

export const useTradingRoutePreselection = ({
    assets,
    onAssetSelect,
    tradingType,
}: UseTradingRoutePreselectionProps) => {
    const { dispatch } = useServices(injectDispatch);
    const navigation = useNavigation<NavigationProp>();
    const { params } = useRoute<RouteProp<AppTabsParamList, AppTabsRoutes.Trading>>();
    const routeTradingType = params?.tradingType;
    const selectedTradeableAssetCryptoId = params?.selectedTradeableAssetCryptoId;
    const selectedReceiveAccount = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, params?.selectedReceiveAccountKey),
    );
    const [areFormDefaultsApplied, setAreFormDefaultsApplied] = useState(false);

    useEffect(() => {
        setAreFormDefaultsApplied(true);
    }, []);

    useEffect(() => {
        if (
            !areFormDefaultsApplied ||
            !selectedTradeableAssetCryptoId ||
            routeTradingType !== tradingType ||
            assets.length === 0
        ) {
            return;
        }

        navigation.setParams({
            selectedTradeableAssetCryptoId: undefined,
            selectedReceiveAccountKey: undefined,
        });

        const selectedAsset = assets.find(
            asset => asset.cryptoId === selectedTradeableAssetCryptoId,
        );

        if (!selectedAsset) {
            return;
        }

        onAssetSelect(selectedAsset);

        if (
            !selectedReceiveAccount ||
            selectedReceiveAccount.symbol !== getSymbolFromTradeableAsset(selectedAsset)
        ) {
            return;
        }

        dispatch(
            tradingActions.setReceiveAccount({
                tradingType,
                accountKey: selectedReceiveAccount.key,
                address: getUnusedAddressFromAccount(selectedReceiveAccount).address,
            }),
        );
    }, [
        areFormDefaultsApplied,
        assets,
        dispatch,
        navigation,
        onAssetSelect,
        routeTradingType,
        selectedReceiveAccount,
        selectedTradeableAssetCryptoId,
        tradingType,
    ]);
};
