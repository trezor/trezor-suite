import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { CryptoId, ExchangeTrade } from 'invity-api';

import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { type SuiteRouterHistoryDep } from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { mockNetworkIcon } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    type ExchangeIssue,
    type TradingExchangeStepType,
    exchangeInitialState,
    getSimulatedReceiveAmount,
    initialState as tradingInitialState,
    useDexExchangeTxSimulation,
    useExchangeIssue,
} from '@suite-common/trading';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { TradingOfferExchange } from './TradingOfferExchange';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../../mocks/mockInitialAppState';

const networkIcon = mockNetworkIcon();

const mockSendTransaction = jest.fn(() => Promise.resolve(true));
const mockSignDataAndConfirm = jest.fn(() => Promise.resolve());
const mockEthAccount = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const mockBtcAccount = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
});
let mockSendAccount = mockEthAccount;

jest.mock('#src/hooks/wallet/useDeviceReadyGuardWithToast', () => ({
    useDeviceReadyGuardWithToast: () => () => Promise.resolve(true),
}));
jest.mock('@suite/device', () => ({
    ...jest.requireActual('@suite/device'),
    useDevice: () => ({ device: { connected: true } }),
}));

type TranslationProps = { id: string };

jest.mock('@suite/intl', () => ({
    ...jest.requireActual('@suite/intl'),
    Translation: ({ id }: TranslationProps) => <span>{id}</span>,
}));

jest.mock('@suite-common/trading', () => ({
    ...jest.requireActual('@suite-common/trading'),
    useDexExchangeTxSimulation: jest.fn(),
    useExchangeIssue: jest.fn(),
    getSimulatedReceiveAmount: jest.fn(),
}));

jest.mock('#src/hooks/wallet/trading/useTradingExchangeTradeActions', () => ({
    useTradingExchangeTradeActions: () => ({
        account: mockSendAccount,
        sendTransaction: mockSendTransaction,
        signDataAndConfirm: mockSignDataAndConfirm,
    }),
}));

jest.mock('#src/hooks/wallet/trading/useTradingExchangeConfirmFees', () => ({
    useTradingExchangeConfirmFees: () => ({
        feeInfo: {},
        composeFormState: {},
        applySelectedFee: jest.fn(),
    }),
}));

type TradingOfferExchangeDetailsProps = { networkFeeEdit?: object };

jest.mock('./TradingOfferExchangeDetails', () => ({
    TradingOfferExchangeDetails: ({ networkFeeEdit }: TradingOfferExchangeDetailsProps) => (
        <div data-testid="network-fee">{networkFeeEdit ? 'editable' : 'fixed'}</div>
    ),
}));

type TradingInfoItemProps = {
    isReceive?: boolean;
    amount?: string;
    isAmountLoading?: boolean;
};

jest.mock('../TradingInfo/TradingInfoItem', () => ({
    TradingInfoItem: ({ isReceive, amount, isAmountLoading }: TradingInfoItemProps) => (
        <div data-testid={`info-item-${isReceive ? 'receive' : 'send'}`}>
            {isAmountLoading ? 'loading' : amount}
        </div>
    ),
}));

const mockUseDexExchangeTxSimulation = jest.mocked(useDexExchangeTxSimulation);
const mockUseExchangeIssue = jest.mocked(useExchangeIssue);
const mockGetSimulatedReceiveAmount = jest.mocked(getSimulatedReceiveAmount);

const ETHEREUM_CRYPTO_ID = 'ethereum' as CryptoId;
const TETHER_CRYPTO_ID = 'ethereum--0xdac17f958d2ee523a2206206994597c13d831ec7' as CryptoId;

const SELECTED_QUOTE: ExchangeTrade = {
    quoteId: 'e6f30f83-8c0f-4a5c-9fa0-2f8a5d0f5b53',
    exchange: 'lifi',
    status: 'CONFIRM',
    isDex: true,
    send: ETHEREUM_CRYPTO_ID,
    receive: TETHER_CRYPTO_ID,
    sendStringAmount: '0.463',
    receiveStringAmount: '1100',
};

const CROSS_CHAIN_QUOTE: ExchangeTrade = {
    ...SELECTED_QUOTE,
    receive: 'bitcoin' as CryptoId,
};

const BTC_DEX_QUOTE: ExchangeTrade = {
    ...SELECTED_QUOTE,
    send: 'bitcoin' as CryptoId,
    dexTx: { from: 'from', to: 'to', data: 'cHNidP8B', value: '0' },
};

const SIGN_DATA_QUOTE: ExchangeTrade = {
    ...SELECTED_QUOTE,
    signData: { type: 'eip712-typed-data', data: {} },
};

const PRICE_IMPACT_ISSUE: ExchangeIssue = {
    type: 'price-impact',
    severity: 'warning',
    deviation: 0.12,
};

type SimulationOverrides = {
    isSimulationEnabled?: boolean;
    isSimulationLoading?: boolean;
    issue?: ExchangeIssue | null;
    simulatedReceiveAmount?: string | null;
    simulationError?: Error | null;
    selectedQuote?: ExchangeTrade;
    formStep?: TradingExchangeStepType;
    isSigning?: boolean;
};

const renderOfferExchange = ({
    isSimulationEnabled = true,
    isSimulationLoading = false,
    issue = null,
    simulatedReceiveAmount = null,
    simulationError = null,
    selectedQuote = SELECTED_QUOTE,
    formStep = exchangeInitialState.formStep,
    isSigning = false,
}: SimulationOverrides = {}) => {
    mockUseDexExchangeTxSimulation.mockReturnValue({
        isEnabled: isSimulationEnabled,
        isLoading: isSimulationLoading,
        error: simulationError,
        data: undefined,
    });
    mockUseExchangeIssue.mockReturnValue({
        isSimulationEnabled,
        isSimulationLoading,
        isSimulation: isSimulationEnabled && !isSimulationLoading,
        issue,
    });
    mockGetSimulatedReceiveAmount.mockReturnValue(simulatedReceiveAmount);

    const report = jest.fn();
    const navigate = jest.fn();
    const { services } = createTestCompositionRoot<
        { services: DesktopAnalyticsDep & SuiteRouterHistoryDep },
        MockSuiteState
    >({
        preloadedState: {
            ...mockInitialAppState,
            router: { ...mockInitialAppState.router, hash: '#eth/0/normal' },
            wallet: {
                ...mockInitialAppState.wallet,
                send: { ...mockInitialAppState.wallet.send, isSigning },
                trading: {
                    ...tradingInitialState,
                    exchange: { ...exchangeInitialState, selectedQuote, formStep },
                },
            },
        } satisfies MockSuiteState,
        services: () => ({
            analytics: mockDesktopAnalytics(report),
            suiteRouterHistory: { ...mockSuiteRouterHistory(), navigate },
        }),
    });
    renderWithProviders({ ...services, networks: { networkIcon } }, <TradingOfferExchange />);

    return { report, navigate };
};

describe('TradingOfferExchange', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockSendAccount = mockEthAccount;
    });

    it.each([true, false])('reviews a swap under the swap title (isDex: %s)', isDex => {
        renderOfferExchange({ selectedQuote: { ...SELECTED_QUOTE, isDex } });

        expect(screen.getByText('TR_TRADING_REVIEW_SWAP')).toBeInTheDocument();
    });

    it('shows the quote receive amount until the simulation provides its own', () => {
        renderOfferExchange();

        expect(screen.getByTestId('info-item-receive')).toHaveTextContent('1100');
        expect(mockGetSimulatedReceiveAmount).toHaveBeenCalledWith(undefined, SELECTED_QUOTE);
    });

    it('prefers the simulated receive amount over the quote one', () => {
        renderOfferExchange({ simulatedReceiveAmount: '950' });

        expect(screen.getByTestId('info-item-receive')).toHaveTextContent('950');
    });

    it('skeletons the receive amount and blocks the confirmation while simulating', () => {
        renderOfferExchange({ isSimulationLoading: true });

        expect(screen.getByTestId('info-item-receive')).toHaveTextContent('loading');
        expect(screen.getByTestId('@trading/offer/confirm-on-trezor-and-send')).toBeDisabled();
    });

    it('blocks the confirmation while another transaction is being signed', () => {
        renderOfferExchange({ isSigning: true });

        expect(screen.getByTestId('@trading/offer/confirm-on-trezor-and-send')).toBeDisabled();
    });

    it('hides the Blockaid subtitle for a cross-chain swap, but keeps simulating', () => {
        renderOfferExchange({ selectedQuote: CROSS_CHAIN_QUOTE });

        expect(screen.queryByTestId('@trading/offer/simulation-subtitle')).not.toBeInTheDocument();
        expect(mockUseDexExchangeTxSimulation).toHaveBeenCalledWith(
            expect.objectContaining({ isEnabled: true }),
        );
    });

    it('hides the Blockaid subtitle for an EIP-712 order, but keeps simulating', () => {
        renderOfferExchange({ selectedQuote: SIGN_DATA_QUOTE });

        expect(screen.queryByTestId('@trading/offer/simulation-subtitle')).not.toBeInTheDocument();
        expect(mockUseDexExchangeTxSimulation).toHaveBeenCalledWith(
            expect.objectContaining({ isEnabled: true }),
        );
    });

    it('shows the Blockaid subtitle for a same-chain swap', () => {
        renderOfferExchange();

        expect(screen.getByTestId('@trading/offer/simulation-subtitle')).toBeInTheDocument();
    });

    it('renders neither the banner nor the Blockaid subtitle when the simulation is off', () => {
        renderOfferExchange({ isSimulationEnabled: false });

        expect(screen.queryByTestId('@trading/offer/simulation-subtitle')).not.toBeInTheDocument();
        expect(screen.queryByTestId('@trading/offer/issue-banner')).not.toBeInTheDocument();
        expect(screen.getByTestId('@trading/offer/confirm-on-trezor-and-send')).toBeEnabled();
    });

    it('gates the swap behind the banner even when the simulation is off', () => {
        renderOfferExchange({ isSimulationEnabled: false, issue: PRICE_IMPACT_ISSUE });

        expect(screen.getByTestId('@trading/offer/issue-banner')).toBeInTheDocument();
        expect(screen.getByTestId('@trading/offer/continue-anyway')).toBeInTheDocument();
        expect(
            screen.queryByTestId('@trading/offer/confirm-on-trezor-and-send'),
        ).not.toBeInTheDocument();
        expect(screen.getByTestId('@trading/offer/back-to-trade-form')).toBeInTheDocument();
    });

    it('replaces the confirmation button with back to trade form on an issue', async () => {
        const { navigate } = renderOfferExchange({ issue: PRICE_IMPACT_ISSUE });

        expect(
            screen.queryByTestId('@trading/offer/confirm-on-trezor-and-send'),
        ).not.toBeInTheDocument();

        await userEvent.click(screen.getByTestId('@trading/offer/back-to-trade-form'));

        expect(navigate).toHaveBeenCalledWith({
            pathname: '/accounts/coinmarket/exchange',
            hash: '#eth/0/normal',
        });
    });

    it('sends the transaction from continue anyway inside the banner', async () => {
        const { report } = renderOfferExchange({ issue: PRICE_IMPACT_ISSUE });

        await userEvent.click(screen.getByTestId('@trading/offer/continue-anyway'));

        expect(mockSendTransaction).toHaveBeenCalledTimes(1);
        expect(report).toHaveBeenCalledWith({
            type: events.tradeExchangeEvent.name,
            payload: {
                action: 'continue',
                step: 'confirm-and-send',
                slippage: undefined,
            },
        });
    });

    it('reports the shown issue', () => {
        const { report } = renderOfferExchange({ issue: PRICE_IMPACT_ISSUE });

        expect(report).toHaveBeenCalledWith({
            type: events.tradingExchangeIssueEvent.name,
            payload: {
                issue: 'price-impact-warning',
                isSimulation: true,
            },
        });
    });

    it('reports leaving for the trade form as a cancellation', async () => {
        const { report } = renderOfferExchange({ issue: PRICE_IMPACT_ISSUE });

        await userEvent.click(screen.getByTestId('@trading/offer/back-to-trade-form'));

        expect(report).toHaveBeenCalledWith({
            type: events.tradeExchangeEvent.name,
            payload: {
                action: 'cancel',
                step: 'confirm-and-send',
                slippage: undefined,
            },
        });
    });

    it('lets the user edit the network fee of an EVM swap', () => {
        renderOfferExchange();

        expect(screen.getByTestId('network-fee')).toHaveTextContent('editable');
    });

    it('shows the PSBT fee of a BTC DEX swap as fixed', () => {
        mockSendAccount = mockBtcAccount;
        renderOfferExchange({ selectedQuote: BTC_DEX_QUOTE });

        expect(screen.getByTestId('network-fee')).toHaveTextContent('fixed');
    });

    it('reports continuing on the sign data step', async () => {
        const { report } = renderOfferExchange({
            selectedQuote: SIGN_DATA_QUOTE,
            formStep: 'SIGN_DATA',
        });

        await userEvent.click(screen.getByTestId('@trading/offer/confirm-on-trezor-and-send'));

        expect(mockSignDataAndConfirm).toHaveBeenCalledTimes(1);
        expect(report).toHaveBeenCalledWith({
            type: events.tradeExchangeEvent.name,
            payload: {
                action: 'continue',
                step: 'confirm-and-send',
                slippage: undefined,
            },
        });
    });
});
