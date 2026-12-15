import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';

import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { asDeviceKey } from '@suite-common/suite-types';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { initialState as tradingInitialState } from '@suite-common/trading';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type StaticSessionId } from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { TradingFormOfferSellActions } from './TradingFormOfferSellActions';
import { type MockSuiteState, mockInitialAppState } from '../../../../../mocks/mockInitialAppState';

const mockUseTradingFormContext = jest.fn();
const mockUseTradingFormOfferCommon = jest.fn();

jest.mock('#src/hooks/wallet/trading/form/useTradingCommonForm', () => ({
    useTradingFormContext: () => mockUseTradingFormContext(),
}));

jest.mock(
    '#src/views/wallet/trading/common/TradingForm/TradingFormOffer/hooks/useTradingFormOfferCommon',
    () => ({ useTradingFormOfferCommon: () => mockUseTradingFormOfferCommon() }),
);

type TradingFormOfferConfirmButtonProps = {
    testId: string;
};

jest.mock(
    '#src/views/wallet/trading/common/TradingForm/TradingFormOffer/components/TradingFormOfferConfirmButton',
    () => ({
        TradingFormOfferConfirmButton: ({ testId }: TradingFormOfferConfirmButtonProps) => (
            <button data-testid={testId} />
        ),
    }),
);

jest.mock('#src/views/wallet/trading/common/TradingKYCWarning', () => ({
    TradingKYCWarning: () => null,
}));

jest.mock(
    '#src/views/wallet/trading/common/TradingForm/TradingFormOffer/components/TradingFormOfferOTC',
    () => ({ TradingFormOfferOTC: () => null }),
);

const DEVICE_STATE: StaticSessionId = '1stTestnetAddress@device_id:0';
const DEVICE_KEY = asDeviceKey('device-key');

const account = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    balance: '100000000',
});

const renderWithNetworkFee = (composed: { fee: string } | undefined) => {
    const { services } = createTestCompositionRoot<
        WithServices<DesktopAnalyticsDep>,
        MockSuiteState
    >({
        preloadedState: {
            ...mockInitialAppState,
            device: {
                selectedDevice: { key: DEVICE_KEY, state: { staticSessionId: DEVICE_STATE } },
            },
            wallet: {
                ...mockInitialAppState.wallet,
                accounts: [account],
                trading: {
                    ...tradingInitialState,
                    composedTransactionInfo: { composed },
                },
            },
        } as unknown as MockSuiteState,
        services: () => ({ analytics: mockDesktopAnalytics() }),
    });
    renderWithProviders(services, <TradingFormOfferSellActions />);
};

describe('TradingFormOfferSellActions', () => {
    beforeEach(() => {
        mockUseTradingFormContext.mockReturnValue({
            deviceKey: DEVICE_KEY,
            watch: () => ({ outputs: [] }),
            shouldSendInSats: false,
            form: { state: { isFormLoading: false } },
        });
        mockUseTradingFormOfferCommon.mockReturnValue({
            quote: { orderId: 'test-order' },
            isBaseButtonDisabled: false,
        });
    });

    it.each([
        ['is shown when the network fee is present', { fee: '12345' }, true],
        ['is hidden when the network fee is missing', undefined, false],
        ['is hidden when the network fee is an empty string', { fee: '' }, false],
    ] as [string, { fee: string } | undefined, boolean][])(
        'confirm button %s',
        (_title, composed, expectedShown) => {
            renderWithNetworkFee(composed);

            expect(!!screen.queryByTestId('@trading/form/sell-button')).toBe(expectedShown);
        },
    );
});
