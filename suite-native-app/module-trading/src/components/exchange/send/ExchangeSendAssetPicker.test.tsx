import { type Store, combineReducers } from '@reduxjs/toolkit';
import type { CryptoId } from 'invity-api';

import { deviceInitialState } from '@suite-common/device';
import { messageSystemInitialState } from '@suite-common/message-system';
import { type NetworkModuleRepositoryDep } from '@suite-common/networks';
import {
    mockNetworkIcon,
    mockNetworkModuleRepository,
    mockNetworksState,
} from '@suite-common/networks/mocks';
import { type QueryClientDep } from '@suite-common/react-query';
import { initialSuiteSyncDataState, initialSuiteSyncState } from '@suite-common/suite-sync';
import {
    type AccountsRootState,
    type WalletSettingsRootState,
    feesInitialState,
    initialWalletSettingsState,
} from '@suite-common/wallet-core';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { type NativeAnalyticsDep, events } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { featureFlagsInitialState } from '@suite-native/feature-flags';
import { Form } from '@suite-native/forms';
import { getTranslation, localeReducer } from '@suite-native/intl';
import {
    type PreloadedStatePartial,
    createLightStore,
    createStaticReducer,
    fireEvent,
    renderHookWithStoreProvider,
    renderWithStoreProvider,
} from '@suite-native/test-utils-store';
import {
    btcAsset,
    getBtcAccount,
    getEthAccount,
    getInitializedTradingState,
    getWalletState,
} from '@suite-native/trading-fixtures';
import {
    type TradingRootState,
    exchangeActions,
    selectAccountsWithTokensToSellSectionList,
    tradingSlice,
} from '@suite-native/trading-state';
import { type ExchangeFormType, type MyAsset } from '@suite-native/trading-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { mockActionType } from '@trezor/redux-utils/mocks';
import { BigNumber } from '@trezor/utils';

import { ExchangeSendAssetPicker } from './ExchangeSendAssetPicker';
import { useExchangeForm } from '../../../hooks/exchange/useExchangeForm';
import { createTradingTestQueryClient } from '../../../test-utils/tradingTestUtils';

type State = TradingRootState & AccountsRootState & WalletSettingsRootState;

jest.mock('@suite-native/trading-state', () => ({
    ...jest.requireActual('@suite-native/trading-state'),
    selectAccountsWithTokensToSellSectionList: jest.fn(),
}));

const mockedSelectAccountsWithTokensToSellSectionListByTradingType =
    selectAccountsWithTokensToSellSectionList as unknown as jest.Mock;
const reportMock = jest.fn();
const services: NativeAnalyticsDep & QueryClientDep & { networks: NetworkModuleRepositoryDep } = {
    analytics: mockNativeAnalytics(reportMock),
    networks: { networkModuleRepository: mockNetworkModuleRepository() },
    queryClient: createTradingTestQueryClient(),
};

const mockNavigate = jest.fn();
const mockSetParams = jest.fn();
let mockSelectedMyAssetAccountKey: string | undefined;
let mockSelectedMyAssetCryptoId: string | undefined;

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ navigate: mockNavigate, setParams: mockSetParams }),
    useRoute: () => ({
        params: {
            tradingType: 'exchange',
            selectedMyAssetAccountKey: mockSelectedMyAssetAccountKey,
            selectedMyAssetCryptoId: mockSelectedMyAssetCryptoId,
        },
    }),
}));

describe('ExchangeSendAssetPicker', () => {
    let form: ExchangeFormType;
    let store: Store<State>;

    const btcAccount = getBtcAccount();
    const ethAccount = getEthAccount();

    const defaultAssets: MyAsset[] = [
        {
            name: 'Bitcoin',
            symbol: asNetworkSymbol('btc'),
            cryptoId: 'bitcoin' as CryptoId,
            balance: '1.23',
            fiatBalance: asBaseCurrencyAmount(new BigNumber(45.6)),
            isEnabled: true,
        },
    ];

    const defaultAccounts = [
        {
            key: 'account1',
            sectionData: btcAccount,
            data: defaultAssets,
        },
        {
            key: 'account2',
            sectionData: { ...ethAccount },
            data: [],
        },
    ];

    const getPreloadedState = (): PreloadedStatePartial<State> => ({
        wallet: {
            trading: getInitializedTradingState(),
            accounts: [btcAccount, ethAccount],
        },
    });

    const renderExchangeForm = () =>
        renderHookWithStoreProvider(() => useExchangeForm(), {
            services: { ...services, store },
        });

    const renderExchangeSendAssetPicker = () =>
        renderWithStoreProvider(<ExchangeSendAssetPicker />, {
            services: {
                ...services,
                store,
                networks: { networkIcon: mockNetworkIcon(), ...services.networks },
            },
            wrapper: ({ children }) => <Form form={form}>{children}</Form>,
        });

    beforeEach(async () => {
        jest.clearAllMocks();
        mockSelectedMyAssetAccountKey = undefined;
        mockSelectedMyAssetCryptoId = undefined;
        const walletState = getWalletState({ tradeType: 'exchange' });
        store = createLightStore({
            reducer: {
                networks: createStaticReducer(
                    mockNetworksState([asNetworkSymbol('btc'), asNetworkSymbol('eth')]),
                ),
                discreetMode: createStaticReducer({ isActive: false }),
                locale: localeReducer,
                device: createStaticReducer(deviceInitialState),
                featureFlags: createStaticReducer(featureFlagsInitialState),
                messageSystem: createStaticReducer(messageSystemInitialState),
                suiteSync: createStaticReducer(initialSuiteSyncState),
                suiteSyncData: createStaticReducer(initialSuiteSyncDataState),
                wallet: combineReducers({
                    settings: createStaticReducer(initialWalletSettingsState),
                    accounts: createStaticReducer(walletState.accounts),
                    fees: createStaticReducer(feesInitialState),
                    fiat: createStaticReducer(walletState.fiat),
                    send: createStaticReducer(walletState.send),
                    trading: tradingSlice.prepareReducer({
                        actionTypes: { storageLoad: mockActionType('storageLoad') },
                    }),
                }),
            },
            preloadedState: getPreloadedState(),
        });
        const { result } = await renderExchangeForm();
        form = result.current;

        mockedSelectAccountsWithTokensToSellSectionListByTradingType.mockReturnValue(
            defaultAccounts,
        );
    });

    it('should navigate to the my asset screen', async () => {
        const { getByLabelText } = await renderExchangeSendAssetPicker();

        await fireEvent.press(getByLabelText('Select asset'));

        expect(mockNavigate).toHaveBeenCalledWith('TradingStack', {
            screen: 'TradingMyAsset',
            params: {
                tradingType: 'exchange',
            },
        });
    });

    it('should navigate to the my asset screen on base currency input press without an asset', async () => {
        const { getByLabelText } = await renderExchangeSendAssetPicker();

        await fireEvent.press(
            getByLabelText(getTranslation('moduleTrading.tradingScreen.baseCurrencyAmountLabel')),
        );

        expect(mockNavigate).toHaveBeenCalledWith('TradingStack', {
            screen: 'TradingMyAsset',
            params: {
                tradingType: 'exchange',
            },
        });
    });

    it('should select asset returned from the screen', async () => {
        mockSelectedMyAssetAccountKey = btcAccount.key;
        mockSelectedMyAssetCryptoId = 'bitcoin';
        await renderExchangeSendAssetPicker();

        const asset = form.getValues('sendAsset');

        expect(asset).toEqual(
            expect.objectContaining({
                cryptoId: 'bitcoin',
            }),
        );
    });

    it('should select account returned from the screen', async () => {
        mockSelectedMyAssetAccountKey = btcAccount.key;
        mockSelectedMyAssetCryptoId = 'bitcoin';
        await renderExchangeSendAssetPicker();

        const accountForm = form.getValues('sendAccount');
        const accountKeyStore = store.getState().wallet.trading.exchange.tradingAccountKey;

        expect(accountForm).toEqual(btcAccount);
        expect(accountKeyStore).toBe(btcAccount.key);
    });

    it('should apply exchange send asset change effects for an asset returned from the screen', async () => {
        form.setValue('sendCryptoAmount', '1');
        mockSelectedMyAssetAccountKey = btcAccount.key;
        mockSelectedMyAssetCryptoId = 'bitcoin';
        const dispatchSpy = jest.spyOn(store, 'dispatch');
        await renderExchangeSendAssetPicker();

        expect(form.getValues('sendCryptoAmount')).toBe('1');
        expect(dispatchSpy).toHaveBeenCalledWith(exchangeActions.sendAssetChanged());
        expect(mockSetParams).toHaveBeenCalledWith({
            selectedMyAssetAccountKey: undefined,
            selectedMyAssetCryptoId: undefined,
        });
        expect(reportMock).toHaveBeenCalledWith({
            type: events.tradingParameterChangedEvent.name,
            payload: {
                type: 'exchange',
                parameter: 'cryptoFrom',
            },
        });
    });

    it('should clear the receive asset and apply its change effects on collision', async () => {
        form.setValue('sendCryptoAmount', '1');
        form.setValue('receiveAsset', btcAsset);
        mockSelectedMyAssetAccountKey = btcAccount.key;
        mockSelectedMyAssetCryptoId = 'bitcoin';
        const dispatchSpy = jest.spyOn(store, 'dispatch');
        await renderExchangeSendAssetPicker();

        expect(form.getValues('receiveAsset')).toBeUndefined();
        expect(dispatchSpy).toHaveBeenCalledWith(exchangeActions.receiveAssetChanged());
        expect(reportMock).toHaveBeenCalledWith({
            type: events.tradingParameterChangedEvent.name,
            payload: {
                type: 'exchange',
                parameter: 'cryptoTo',
            },
        });
    });

    it('should not apply receive asset change effects when there is no collision', async () => {
        form.setValue('sendCryptoAmount', '1');
        mockSelectedMyAssetAccountKey = btcAccount.key;
        mockSelectedMyAssetCryptoId = 'bitcoin';
        const dispatchSpy = jest.spyOn(store, 'dispatch');
        await renderExchangeSendAssetPicker();

        expect(form.getValues('receiveAsset')).toBeUndefined();
        expect(dispatchSpy).not.toHaveBeenCalledWith(exchangeActions.receiveAssetChanged());
        expect(reportMock).not.toHaveBeenCalledWith({
            type: events.tradingParameterChangedEvent.name,
            payload: {
                type: 'exchange',
                parameter: 'cryptoTo',
            },
        });
    });
});
