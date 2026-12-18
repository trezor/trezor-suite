import '@suite-common/test-utils/globalOverrides';

import { useSelector } from 'react-redux';

import { type UnknownAction } from '@reduxjs/toolkit';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { mockGeolocationStateInCountry } from '@suite-common/geolocation/mocks';
import { Feature } from '@suite-common/message-system';
import { mockMessageSystemStateWithFeatureFlags } from '@suite-common/message-system/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    type TradingRootState,
    type TradingType,
    getCryptoId,
    prepareTradingReducer,
    selectTradingBuyAccountKey,
    selectTradingBuyTransactionId,
    selectTradingExchangeAccountKey,
    selectTradingExchangeTransactionId,
    selectTradingSellAccountKey,
    selectTradingSellTransactionId,
    initialState as tradingInitialState,
} from '@suite-common/trading';
import { type Account } from '@suite-common/wallet-types';
import { mockAccountKey, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { mockActionType } from '@trezor/redux-utils/mocks';

import { useMessageSystemTrading } from '#src/hooks/suite/useMessageSystemTrading';
import { type TradingExchangeFormOptions } from '#src/hooks/wallet/trading/form/exchange/useTradingExchangeForm';
import { renderWithProviders } from '#src/support/test-utils/hooksHelper';
import { TradingBuyFormWrapper } from '#src/views/wallet/trading/buy/TradingBuyFormWrapper';
import { TradingExchangeFormWrapper } from '#src/views/wallet/trading/exchange/TradingExchangeFormWrapper';
import { TradingSellFormWrapper } from '#src/views/wallet/trading/sell/TradingSellFormWrapper';

import { TradingFormEmbed } from './TradingFormEmbed';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../mocks/mockInitialAppState';

jest.mock('#src/hooks/suite/useMessageSystemTrading', () => ({
    useMessageSystemTrading: jest.fn(),
}));
jest.mock('#src/views/wallet/trading/buy/TradingBuyFormWrapper', () => ({
    TradingBuyFormWrapper: jest.fn(),
}));
jest.mock('#src/views/wallet/trading/sell/TradingSellFormWrapper', () => ({
    TradingSellFormWrapper: jest.fn(),
}));
jest.mock('#src/views/wallet/trading/exchange/TradingExchangeFormWrapper', () => ({
    TradingExchangeFormWrapper: jest.fn(),
}));

type TradingSliceSelectors = {
    accountKey: (state: TradingRootState) => Account['key'] | undefined;
    transactionId: (state: TradingRootState) => string | undefined;
};

const selectorsByType: Record<TradingType, TradingSliceSelectors> = {
    buy: { accountKey: selectTradingBuyAccountKey, transactionId: selectTradingBuyTransactionId },
    sell: {
        accountKey: selectTradingSellAccountKey,
        transactionId: selectTradingSellTransactionId,
    },
    exchange: {
        accountKey: selectTradingExchangeAccountKey,
        transactionId: selectTradingExchangeTransactionId,
    },
};

type WrapperRender = {
    accountKey: Account['key'] | undefined;
    transactionId: string | undefined;
};

const wrapperRenders: WrapperRender[] = [];

const recordingWrapper = (type: TradingType) => () => {
    const accountKey = useSelector(selectorsByType[type].accountKey);
    const transactionId = useSelector(selectorsByType[type].transactionId);

    wrapperRenders.push({ accountKey, transactionId });

    return <div data-testid={`trading-form-wrapper/${type}`} />;
};

const tradingReducer = prepareTradingReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
});

const HOST_ACCOUNT = mockWalletAccount({ symbol: asNetworkSymbol('btc') });
const previousAccountKey = mockAccountKey({ descriptor: 'previousaccount' });

type RenderEmbedParams = {
    type: TradingType;
    onTypeChange?: (type: TradingType) => void;
    exchangeFormOptions?: TradingExchangeFormOptions;
    isRegionRestricted?: boolean;
    disabledTypes?: TradingType[];
};

const renderEmbed = ({
    type,
    onTypeChange,
    exchangeFormOptions,
    isRegionRestricted = false,
    disabledTypes = [],
}: RenderEmbedParams) => {
    const preloadedState = {
        ...mockInitialAppState,
        messageSystem: mockMessageSystemStateWithFeatureFlags(
            {
                [Feature.regions.presenceRestriction]: isRegionRestricted,
                ...Object.fromEntries(
                    disabledTypes.map(disabledType => [Feature.trading[disabledType], false]),
                ),
            },
            { [Feature.regions.presenceRestriction]: { countries: ['US'] } },
        ),
        geolocation: mockGeolocationStateInCountry('US'),
        wallet: {
            ...mockInitialAppState.wallet,
            trading: {
                ...tradingInitialState,
                buy: {
                    ...tradingInitialState.buy,
                    tradingAccountKey: previousAccountKey,
                    receiveAccountKey: previousAccountKey,
                    transactionId: 'stale-order',
                },
                sell: {
                    ...tradingInitialState.sell,
                    tradingAccountKey: previousAccountKey,
                    transactionId: 'stale-order',
                },
                exchange: {
                    ...tradingInitialState.exchange,
                    tradingAccountKey: previousAccountKey,
                    transactionId: 'stale-order',
                },
            },
        },
    } as unknown as MockSuiteState;

    const { services } = createTestCompositionRoot<void, MockSuiteState>({
        reducer: (state = preloadedState, action: UnknownAction) => ({
            ...state,
            wallet: { ...state.wallet, trading: tradingReducer(state.wallet.trading, action) },
        }),
        preloadedState,
    });

    renderWithProviders(
        services,
        <TradingFormEmbed
            type={type}
            account={HOST_ACCOUNT}
            onTypeChange={onTypeChange}
            formOptions={exchangeFormOptions && { exchange: exchangeFormOptions }}
        />,
    );

    return services.store;
};

describe('TradingFormEmbed', () => {
    beforeEach(() => {
        wrapperRenders.length = 0;
        jest.mocked(useMessageSystemTrading).mockReturnValue({
            isDisabled: false,
            content: undefined,
        });
        jest.mocked(TradingBuyFormWrapper).mockImplementation(recordingWrapper('buy'));
        jest.mocked(TradingSellFormWrapper).mockImplementation(recordingWrapper('sell'));
        jest.mocked(TradingExchangeFormWrapper).mockImplementation(recordingWrapper('exchange'));
    });

    it.each<TradingType>(['buy', 'sell', 'exchange'])(
        'binds the %s form to the host account before the form renders',
        type => {
            const store = renderEmbed({ type });

            expect(screen.getByTestId(`trading-form-wrapper/${type}`)).toBeInTheDocument();
            expect(wrapperRenders[0]).toEqual({
                accountKey: HOST_ACCOUNT.key,
                transactionId: undefined,
            });
            expect(store.getState().wallet.trading[type].tradingAccountKey).toBe(HOST_ACCOUNT.key);
        },
    );

    it('shows the disabled card with the type tabs and leaves the trading state untouched while the type is disabled', () => {
        const onTypeChange = mock<(type: TradingType) => void>();

        const store = renderEmbed({ type: 'sell', onTypeChange, disabledTypes: ['sell'] });

        expect(screen.queryByTestId('trading-form-wrapper/sell')).not.toBeInTheDocument();
        expect(screen.getByTestId('@trading/type-disabled')).toBeInTheDocument();
        expect(screen.getByTestId('@trading/menu/wallet-trading-buy')).toBeInTheDocument();
        expect(store.getState().wallet.trading.sell.tradingAccountKey).toBe(previousAccountKey);
        expect(store.getState().wallet.trading.sell.transactionId).toBe('stale-order');
    });

    it('renders nothing and leaves the trading state untouched when restricted', () => {
        const onTypeChange = mock<(type: TradingType) => void>();
        const store = renderEmbed({ type: 'buy', onTypeChange, isRegionRestricted: true });

        expect(screen.queryByTestId('trading-form-wrapper/buy')).not.toBeInTheDocument();
        expect(screen.queryByTestId('@trading/menu/wallet-trading-buy')).not.toBeInTheDocument();
        expect(store.getState().wallet.trading.buy.tradingAccountKey).toBe(previousAccountKey);
    });

    it('renders no type tabs without a type change handler', () => {
        renderEmbed({ type: 'buy' });

        expect(screen.queryByTestId('@trading/menu/wallet-trading-buy')).not.toBeInTheDocument();
    });

    it('lets the host switch the type through the tabs', async () => {
        const onTypeChange = mock<(type: TradingType) => void>();
        renderEmbed({ type: 'buy', onTypeChange });

        await userEvent.click(screen.getByTestId('@trading/menu/wallet-trading-sell'));

        expect(onTypeChange).toHaveBeenCalledWith('sell');
    });

    it.each<TradingExchangeFormOptions | undefined>([
        { isDexOnly: true, receiveCryptoId: getCryptoId(asNetworkSymbol('eth')) },
        undefined,
    ])('passes the swap form options %o to the swap form', exchangeFormOptions => {
        renderEmbed({ type: 'exchange', exchangeFormOptions });

        expect(jest.mocked(TradingExchangeFormWrapper).mock.lastCall?.[0]).toEqual({
            options: exchangeFormOptions,
        });
    });
});
