import { type Store } from '@reduxjs/toolkit';

import { getUnusedAddressFromAccount } from '@suite-common/trading';
import { type AccountKey } from '@suite-common/wallet-types';
import { renderHookWithStoreProvider } from '@suite-native/test-utils-store';
import {
    btc1NormalAccount,
    btcAsset,
    eth1NormalAccount,
    ethAsset,
} from '@suite-native/trading-fixtures';
import { type TradingRootState, tradingActions } from '@suite-native/trading-state';
import { type TradeableAsset } from '@suite-native/trading-types';

import { useTradingRoutePreselection } from './useTradingRoutePreselection';
import { createTradingTestStore } from '../../test-utils/tradingTestUtils';

type RouteParams = {
    tradingType?: string;
    selectedTradeableAssetCryptoId?: string;
    selectedReceiveAccountKey?: AccountKey;
};

const mockSetParams = jest.fn();
let mockRouteParams: RouteParams = {};

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ navigate: jest.fn(), setParams: mockSetParams }),
    useRoute: () => ({ params: mockRouteParams }),
}));

const tradeableAssets = [btcAsset, ethAsset];

describe('useTradingRoutePreselection', () => {
    let store: Store<TradingRootState>;
    let dispatchSpy: jest.SpyInstance;
    const onAssetSelect = jest.fn();

    const renderRoutePreselection = (assets: TradeableAsset[] = tradeableAssets) =>
        renderHookWithStoreProvider(
            () => useTradingRoutePreselection({ assets, onAssetSelect, tradingType: 'buy' }),
            { services: { store } },
        );

    beforeEach(() => {
        jest.clearAllMocks();
        mockRouteParams = { tradingType: 'buy' };
        store = createTradingTestStore({
            tradeType: 'buy',
            overrides: { wallet: { accounts: [btc1NormalAccount, eth1NormalAccount] } },
        });
        dispatchSpy = jest.spyOn(store, 'dispatch');
    });

    it('should apply the asset and the receive account passed when the trading tab opens', async () => {
        mockRouteParams = {
            tradingType: 'buy',
            selectedTradeableAssetCryptoId: ethAsset.cryptoId,
            selectedReceiveAccountKey: eth1NormalAccount.key,
        };

        await renderRoutePreselection();

        expect(onAssetSelect).toHaveBeenCalledTimes(1);
        expect(onAssetSelect).toHaveBeenCalledWith(ethAsset);
        expect(dispatchSpy).toHaveBeenCalledTimes(1);
        expect(dispatchSpy).toHaveBeenCalledWith(
            tradingActions.setReceiveAccount({
                tradingType: 'buy',
                accountKey: eth1NormalAccount.key,
                address: getUnusedAddressFromAccount(eth1NormalAccount).address,
            }),
        );
        expect(Math.min(...onAssetSelect.mock.invocationCallOrder)).toBeLessThan(
            Math.min(...dispatchSpy.mock.invocationCallOrder),
        );
        expect(mockSetParams).toHaveBeenCalledWith({
            selectedTradeableAssetCryptoId: undefined,
            selectedReceiveAccountKey: undefined,
        });
    });

    it('should not set a receive account from another network', async () => {
        mockRouteParams = {
            tradingType: 'buy',
            selectedTradeableAssetCryptoId: ethAsset.cryptoId,
            selectedReceiveAccountKey: btc1NormalAccount.key,
        };

        await renderRoutePreselection();

        expect(onAssetSelect).toHaveBeenCalledWith(ethAsset);
        expect(dispatchSpy).not.toHaveBeenCalled();
        expect(mockSetParams).toHaveBeenCalledWith({
            selectedTradeableAssetCryptoId: undefined,
            selectedReceiveAccountKey: undefined,
        });
    });

    it('should drop the params when the asset is not tradeable', async () => {
        mockRouteParams = {
            tradingType: 'buy',
            selectedTradeableAssetCryptoId: ethAsset.cryptoId,
            selectedReceiveAccountKey: eth1NormalAccount.key,
        };

        await renderRoutePreselection([btcAsset]);

        expect(onAssetSelect).not.toHaveBeenCalled();
        expect(dispatchSpy).not.toHaveBeenCalled();
        expect(mockSetParams).toHaveBeenCalledWith({
            selectedTradeableAssetCryptoId: undefined,
            selectedReceiveAccountKey: undefined,
        });
    });

    it('should keep the params while the tradeable assets are loading', async () => {
        mockRouteParams = {
            tradingType: 'buy',
            selectedTradeableAssetCryptoId: ethAsset.cryptoId,
            selectedReceiveAccountKey: eth1NormalAccount.key,
        };

        await renderRoutePreselection([]);

        expect(onAssetSelect).not.toHaveBeenCalled();
        expect(mockSetParams).not.toHaveBeenCalled();
    });
});
