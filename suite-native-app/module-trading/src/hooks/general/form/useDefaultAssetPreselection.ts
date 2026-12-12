import { useEffect, useEffectEvent } from 'react';
import { useSelector } from 'react-redux';

import {
    type NavigationProp,
    type RouteProp,
    useNavigation,
    useRoute,
} from '@react-navigation/native';

import {
    type TradingRootState,
    type TradingType,
    getUnusedAddressFromAccount,
    selectTradingCoinInfoByCryptoId,
} from '@suite-common/trading';
import { type Account } from '@suite-common/wallet-types';
import { type AppTabsParamList, type AppTabsRoutes } from '@suite-native/navigation';
import { coinInfoToTradeableAsset, getSymbolFromTradeableAsset } from '@suite-native/trading-atoms';
import {
    type CombinedSelectorsRootState,
    selectVisibleDeviceAccountsByNetworkSymbolSorted,
    tradingActions,
} from '@suite-native/trading-state';
import { type TradeableAsset } from '@suite-native/trading-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { type ChangeTradeableAsset } from './useTradeableAssetChange';
import { TRADING_FORM_DEFAULT_ASSETS } from '../../../constants';
import {
    findOwnedAssetByCryptoIds,
    findTradeableAssetByCryptoIds,
} from '../../../utils/general/defaultAssetUtils';
import { useTradingMyAssets } from '../useTradingMyAssets';

type AssetPreselection = {
    asset: TradeableAsset;
    account?: Account;
};

type UseAssetPreselectionParams = {
    preselection: AssetPreselection | undefined;
    skipInitialSelection?: boolean;
    selectedAsset: TradeableAsset | undefined;
    changeAsset: ChangeTradeableAsset;
    clearAsset: () => void;
};

const useAssetPreselection = ({
    preselection,
    skipInitialSelection,
    selectedAsset,
    changeAsset,
    clearAsset,
}: UseAssetPreselectionParams) => {
    const applyPreselection = useEffectEvent(() => {
        if (skipInitialSelection || selectedAsset || !preselection) {
            return;
        }

        changeAsset(preselection.asset, preselection.account, { shouldReportAnalytics: false });
    });

    useEffect(() => {
        applyPreselection();
    }, []);

    const applyDefaultAsset = () => {
        if (!preselection) {
            clearAsset();

            return;
        }

        changeAsset(preselection.asset, preselection.account, { shouldReportAnalytics: false });
    };

    return applyDefaultAsset;
};

type UseDefaultSendAssetPreselectionParams = {
    tradingType: Exclude<TradingType, 'buy'>;
    selectedAsset: TradeableAsset | undefined;
    changeAsset: ChangeTradeableAsset;
    clearAsset: () => void;
};

export const useDefaultSendAssetPreselection = ({
    tradingType,
    selectedAsset,
    changeAsset,
    clearAsset,
}: UseDefaultSendAssetPreselectionParams) => {
    const myAssets = useTradingMyAssets(tradingType);

    const ownedAsset = findOwnedAssetByCryptoIds(
        myAssets,
        TRADING_FORM_DEFAULT_ASSETS[tradingType].send,
    );
    const coinInfo = useSelector((state: TradingRootState) =>
        selectTradingCoinInfoByCryptoId(state, ownedAsset?.cryptoId),
    );

    const preselection =
        ownedAsset && coinInfo
            ? {
                  asset: coinInfoToTradeableAsset(ownedAsset.cryptoId, coinInfo),
                  account: ownedAsset.account,
              }
            : undefined;

    return useAssetPreselection({ preselection, selectedAsset, changeAsset, clearAsset });
};

type UseDefaultReceiveAssetPreselectionParams = {
    tradingType: Exclude<TradingType, 'sell'>;
    tradeableAssets: TradeableAsset[];
    selectedAsset: TradeableAsset | undefined;
    changeAsset: ChangeTradeableAsset;
    clearAsset: () => void;
};

export const useDefaultReceiveAssetPreselection = ({
    tradingType,
    tradeableAssets,
    selectedAsset,
    changeAsset,
    clearAsset,
}: UseDefaultReceiveAssetPreselectionParams) => {
    const navigation = useNavigation<NavigationProp<AppTabsParamList, AppTabsRoutes.Trading>>();
    const { params } = useRoute<RouteProp<AppTabsParamList, AppTabsRoutes.Trading>>();
    const { dispatch } = useServices(injectDispatch);
    const prefill = params?.tradingType === tradingType ? params.prefillReceive : undefined;
    const asset = prefill
        ? tradeableAssets.find(candidate => candidate.cryptoId === prefill.cryptoId)
        : findTradeableAssetByCryptoIds(
              tradeableAssets,
              TRADING_FORM_DEFAULT_ASSETS[tradingType].receive,
          );

    const prefillAccount = useSelector((state: CombinedSelectorsRootState) => {
        if (!prefill || !asset) return undefined;

        const symbol = getSymbolFromTradeableAsset(asset);

        return selectVisibleDeviceAccountsByNetworkSymbolSorted(state, symbol ?? null).find(
            account => account.key === prefill.accountKey,
        );
    });

    const applyDefaultAsset = useAssetPreselection({
        preselection: asset && (!prefill || prefillAccount) ? { asset } : undefined,
        skipInitialSelection: !!prefill,
        selectedAsset,
        changeAsset,
        clearAsset,
    });

    const applyPrefill = useEffectEvent(() => {
        applyDefaultAsset();
        if (prefillAccount) {
            const { address } = getUnusedAddressFromAccount(prefillAccount);
            dispatch(
                tradingActions.setReceiveAccount({
                    tradingType,
                    accountKey: prefillAccount.key,
                    address,
                }),
            );
        }
        navigation.setParams({ prefillReceive: undefined });
    });

    useEffect(() => {
        if (prefill) {
            applyPrefill();
        }
    }, [prefill]);

    return applyDefaultAsset;
};
