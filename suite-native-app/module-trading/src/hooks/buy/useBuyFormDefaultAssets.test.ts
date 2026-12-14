import type { CryptoId } from 'invity-api';

import { type AccountKey } from '@suite-common/wallet-types';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { act, renderHookWithStoreProvider, screen } from '@suite-native/test-utils-store';
import {
    MOCK_ACCOUNT_DEVICE_SESSION_ID,
    btc1NormalAccount,
    eth2legacyAccount,
    ethAsset,
    getInitializedTradingState,
} from '@suite-native/trading-fixtures';
import { buyActions, tradingActions } from '@suite-native/trading-state';
import { FirmwareType } from '@trezor/connect';

import { useBuyForm } from './useBuyForm';
import { useBuyFormDefaultAssets } from './useBuyFormDefaultAssets';
import {
    createTradingFeatureFlags,
    createTradingTestStore,
} from '../../test-utils/tradingTestUtils';

const mockSetParams = jest.fn();
let mockPrefillReceive: { cryptoId: CryptoId; accountKey: AccountKey } | undefined;

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ setParams: mockSetParams }),
    useRoute: () => ({
        params: { tradingType: 'buy', prefillReceive: mockPrefillReceive },
    }),
}));

const BITCOIN = 'bitcoin' as CryptoId;
const ETHEREUM = 'ethereum' as CryptoId;

const services: NativeAnalyticsDep = {
    analytics: mockNativeAnalytics(),
};

describe('useBuyFormDefaultAssets', () => {
    const renderBuyFormWithDefaults = async (supportedCryptoCurrencies: CryptoId[]) => {
        const tradingState = getInitializedTradingState('buy');
        const store = createTradingTestStore({
            overrides: {
                device: {
                    selectedDevice: {
                        firmwareType: FirmwareType.Universal,
                        state: { staticSessionId: MOCK_ACCOUNT_DEVICE_SESSION_ID },
                    },
                },
                featureFlags: createTradingFeatureFlags(),
                wallet: {
                    trading: {
                        buy: {
                            buyInfo: {
                                ...tradingState.buy.buyInfo!,
                                supportedCryptoCurrencies,
                            },
                        },
                    },
                },
            },
        });

        const rendered = await renderHookWithStoreProvider(
            () => {
                const form = useBuyForm();
                useBuyFormDefaultAssets(form);

                return form;
            },
            { services: { ...services, store } },
        );

        return { ...rendered, store };
    };

    beforeEach(() => {
        jest.clearAllMocks();
    });

    afterEach(async () => {
        mockPrefillReceive = undefined;
        await screen.unmount();
    });

    it('uses the requested receive asset instead of the default without a manual change event', async () => {
        mockPrefillReceive = { cryptoId: ETHEREUM, accountKey: eth2legacyAccount.key };

        const { result } = await renderBuyFormWithDefaults([ETHEREUM, BITCOIN]);

        expect(result.current.getValues('asset')?.cryptoId).toBe(ETHEREUM);
        expect(result.current.getValues('receiveAccount')?.account.key).toBe(eth2legacyAccount.key);
        expect(mockSetParams).toHaveBeenCalledWith({ prefillReceive: undefined });
        expect(services.analytics.report).not.toHaveBeenCalled();
    });

    it('replaces an existing selection when Earn opens the same form again', async () => {
        const { result, rerender } = await renderBuyFormWithDefaults([ETHEREUM, BITCOIN]);
        expect(result.current.getValues('asset')?.cryptoId).toBe(BITCOIN);

        mockPrefillReceive = { cryptoId: ETHEREUM, accountKey: eth2legacyAccount.key };
        await rerender({});

        expect(result.current.getValues('asset')?.cryptoId).toBe(ETHEREUM);
        expect(result.current.getValues('receiveAccount')?.account.key).toBe(eth2legacyAccount.key);
        expect(services.analytics.report).not.toHaveBeenCalled();
    });

    it('leaves the receive asset empty when the requested asset is unavailable', async () => {
        mockPrefillReceive = { cryptoId: ETHEREUM, accountKey: eth2legacyAccount.key };

        const { result } = await renderBuyFormWithDefaults([BITCOIN]);

        expect(result.current.getValues('asset')).toBeUndefined();
        expect(mockSetParams).toHaveBeenCalledWith({ prefillReceive: undefined });
    });

    it('does not silently switch to another account for a mismatched network', async () => {
        mockPrefillReceive = { cryptoId: ETHEREUM, accountKey: btc1NormalAccount.key };

        const { result } = await renderBuyFormWithDefaults([ETHEREUM, BITCOIN]);

        expect(result.current.getValues('asset')).toBeUndefined();
        expect(result.current.getValues('receiveAccount')).toBeUndefined();
    });

    it('should preselect bitcoin and its receive account', async () => {
        const { result } = await renderBuyFormWithDefaults([ETHEREUM, BITCOIN]);

        expect(result.current.getValues('asset')?.cryptoId).toBe('bitcoin');
        expect(result.current.getValues('receiveAccount')?.account.symbol).toBe('btc');
    });

    it('should leave the asset empty when bitcoin cannot be bought', async () => {
        const { result } = await renderBuyFormWithDefaults([ETHEREUM]);

        expect(result.current.getValues('asset')).toBeUndefined();
    });

    it('should replace the selected asset with bitcoin on form reset request', async () => {
        const { result, store } = await renderBuyFormWithDefaults([ETHEREUM, BITCOIN]);

        await act(() => {
            result.current.setValue('asset', ethAsset);
            result.current.setValue('fiatValue', '100');
            store.dispatch(buyActions.assetChanged());
        });

        expect(result.current.getValues('receiveAccount')?.account.symbol).toBe('eth');

        await act(() => {
            store.dispatch(tradingActions.requestTradingFormReset('buy'));
        });

        expect(result.current.getValues('asset')?.cryptoId).toBe('bitcoin');
        expect(result.current.getValues('receiveAccount')?.account.symbol).toBe('btc');
        expect(result.current.getValues('fiatValue')).toBeUndefined();
    });
});
