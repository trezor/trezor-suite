import { type Store } from '@reduxjs/toolkit';

import { type useListDataFilter } from '@suite-common/trading';
import { type AccountsRootState, type WalletSettingsRootState } from '@suite-common/wallet-core';
import { type NativeAnalyticsDep, events } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { Form } from '@suite-native/forms';
import { getTranslation } from '@suite-native/intl';
import {
    act,
    fireEvent,
    renderHookWithStoreProvider,
    renderWithStoreProvider,
    screen,
} from '@suite-native/test-utils-store';
import { type TradingRootState, sellActions } from '@suite-native/trading-state';
import { type SellFormType } from '@suite-native/trading-types';

import { SellFiatCurrencyPicker } from './SellFiatCurrencyPicker';
import { useSellForm } from '../../../hooks/sell/useSellForm';
import {
    createTradingTestQueryClient,
    createTradingTestStore,
} from '../../../test-utils/tradingTestUtils';

type State = TradingRootState & AccountsRootState & WalletSettingsRootState;

let mockUseListDataFilter: typeof useListDataFilter;
const reportMock = jest.fn();
const services: NativeAnalyticsDep = {
    analytics: mockNativeAnalytics(reportMock),
};

jest.mock('@suite-common/trading', () => ({
    ...jest.requireActual('@suite-common/trading'),
    useListDataFilter: (rawData: unknown[], filterCallback: (i: unknown, f: string) => boolean) =>
        mockUseListDataFilter(rawData, filterCallback),
}));

describe('SellFiatCurrencyPicker', () => {
    let form: SellFormType;
    let store: Store<State>;
    let queryClient: ReturnType<typeof createTradingTestQueryClient>;

    beforeEach(async () => {
        queryClient = createTradingTestQueryClient();
        mockUseListDataFilter = jest.requireActual('@suite-common/trading').useListDataFilter;
        reportMock.mockClear();
        store = createTradingTestStore({ tradeType: 'sell' });
        const { result } = await renderHookWithStoreProvider(() => useSellForm(), {
            services: { ...services, store, queryClient },
        });
        form = result.current;
    });

    afterEach(async () => {
        await screen.unmount();
    });

    const renderFiatCurrencyPicker = () =>
        renderWithStoreProvider(
            <Form form={form}>
                <SellFiatCurrencyPicker />
            </Form>,
            { services: { ...services, store, queryClient } },
        );

    it('should display selected currency', async () => {
        const { getByLabelText } = await renderFiatCurrencyPicker();

        expect(
            getByLabelText(getTranslation('moduleTrading.selectFiat.buttonTitle')),
        ).toHaveTextContent(/USD/);
    });

    it('should allow to select currency', async () => {
        const { getByText, getByLabelText } = await renderFiatCurrencyPicker();

        await fireEvent.press(
            getByLabelText(getTranslation('moduleTrading.selectFiat.buttonTitle')),
        );
        await fireEvent.press(getByText('PLN'));

        // wait for validators to run
        await act(() => Promise.resolve());

        expect(
            getByLabelText(getTranslation('moduleTrading.selectFiat.buttonTitle')),
        ).toHaveTextContent(/PLN/);
    });

    it('should apply sell fiat currency change effects on selection', async () => {
        form.setValue('fiatStringAmount', '100');
        const dispatchSpy = jest.spyOn(store, 'dispatch');
        const { getByText, getByLabelText } = await renderFiatCurrencyPicker();

        await fireEvent.press(
            getByLabelText(getTranslation('moduleTrading.selectFiat.buttonTitle')),
        );
        await fireEvent.press(getByText('PLN'));
        await act(() => Promise.resolve());

        expect(form.getValues('fiatStringAmount')).toBe('100');
        expect(dispatchSpy).toHaveBeenCalledWith(sellActions.fiatCurrencyChanged());
        expect(reportMock).toHaveBeenCalledWith({
            type: events.tradingParameterChangedEvent.name,
            payload: {
                type: 'sell',
                parameter: 'fiat',
            },
        });
    });

    it('should display empty component when filtered data is empty', async () => {
        mockUseListDataFilter = () => ({
            filteredData: [],
            setFilterValue: jest.fn(),
            filterValue: 'test-key',
        });

        const { getByText } = await renderFiatCurrencyPicker();

        expect(
            getByText(getTranslation('moduleTrading.fiatCurrencySheet.emptyTitle')),
        ).toBeTruthy();
        expect(
            getByText(getTranslation('moduleTrading.fiatCurrencySheet.emptyDescription')),
        ).toBeTruthy();
    });
});
