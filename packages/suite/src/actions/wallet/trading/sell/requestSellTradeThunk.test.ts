import { type CryptoId, type SellFiatTrade, type SellProviderInfo } from 'invity-api';

import { mockGetHttpReceiverAddress } from '@suite/desktop-app-api/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { initialState as tradingInitialState } from '@suite-common/trading';
import { mockTradingQueryClient } from '@suite-common/trading/mocks';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import type { StaticSessionId } from '@trezor/connect';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type RequestSellTradeThunkDeps,
    type RequestSellTradeThunkState,
    requestSellTradeThunk,
} from './requestSellTradeThunk';

const mockCreateQuoteLink = jest.fn((..._args: unknown[]) => Promise.resolve('https://return.url'));
jest.mock('#src/utils/wallet/trading/sellUtils', () => ({
    ...jest.requireActual('#src/utils/wallet/trading/sellUtils'),
    createQuoteLink: (...args: unknown[]) => mockCreateQuoteLink(...args),
}));

let redirectResponse: unknown;
const mockHandleTradeThunk = jest.fn((args: unknown) =>
    Object.assign(
        () => {
            if (redirectResponse) {
                (args as { processResponseData?: (r: unknown) => void }).processResponseData?.(
                    redirectResponse,
                );
            }

            return Promise.resolve();
        },
        { args },
    ),
);
jest.mock('@suite-common/trading', () => {
    const actual = jest.requireActual('@suite-common/trading');

    return {
        ...actual,
        sellThunks: {
            ...actual.sellThunks,
            handleTradeThunk: (args: unknown) => mockHandleTradeThunk(args),
        },
    };
});

const mockSubmitRequestForm = jest.fn((..._args: unknown[]) => () => {});
jest.mock('../tradingCommonActions', () => ({
    ...jest.requireActual('../tradingCommonActions'),
    submitRequestFormThunk: (...args: unknown[]) => mockSubmitRequestForm(...args),
}));

const DEVICE_STATE: StaticSessionId = '1stTestnetAddress@device_id:0';

const ACCOUNT: Account = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    descriptor: asAccountDescriptor('btcAccount'),
    balance: '100000000',
});

const QUOTE: SellFiatTrade = {
    exchange: 'cexdirect',
    orderId: 'order-1',
    paymentMethod: 'bankTransfer',
    country: 'DE',
    fiatCurrency: 'EUR',
    cryptoCurrency: 'bitcoin' as CryptoId,
    cryptoStringAmount: '0.01',
    amountInCrypto: true,
};

const buildStore = (accounts: Account[] = [ACCOUNT]) =>
    createTestCompositionRoot<RequestSellTradeThunkDeps, RequestSellTradeThunkState>({
        preloadedState: {
            device: { selectedDevice: { state: { staticSessionId: DEVICE_STATE } } },
            tokenDefinitions: {},
            wallet: {
                accounts,
                trading: {
                    ...tradingInitialState,
                    composedTransactionInfo: { selectedFee: 'normal', composed: undefined },
                    sell: {
                        ...tradingInitialState.sell,
                        quotesRequest: {
                            country: 'DE',
                            fiatCurrency: 'EUR',
                            cryptoCurrency: 'bitcoin',
                            amountInCrypto: true,
                        },
                    },
                },
            },
        },
        services: () => ({
            desktopApi: { getHttpReceiverAddress: mockGetHttpReceiverAddress() },
            queryClient: mockTradingQueryClient({
                sellCatalog: {
                    providerInfos: { cexdirect: { flow: 'PAYMENT_GATE' } as SellProviderInfo },
                    supportedCryptoCurrencies: new Set(),
                    supportedFiatCurrencies: new Set(),
                    country: 'DE',
                },
            }),
        }),
    }).services.store;

describe('requestSellTradeThunk', () => {
    beforeEach(() => {
        mockCreateQuoteLink.mockClear();
        mockHandleTradeThunk.mockClear();
        mockSubmitRequestForm.mockClear();
        redirectResponse = undefined;
    });

    it('dispatches handleTradeThunk with the account, trade and resolved return url', async () => {
        const store = buildStore();

        await store.dispatch(requestSellTradeThunk({ quote: QUOTE })).unwrap();

        expect(mockHandleTradeThunk).toHaveBeenCalledWith(
            expect.objectContaining({
                account: ACCOUNT,
                trade: QUOTE,
                returnUrl: 'https://return.url',
            }),
        );
    });

    it('does nothing when no account can be resolved', async () => {
        const store = buildStore([]);

        await store.dispatch(requestSellTradeThunk({ quote: QUOTE })).unwrap();

        expect(mockHandleTradeThunk).not.toHaveBeenCalled();
    });

    it('submits the request form when the partner trade returns a redirect form', async () => {
        const form = { formMethod: 'IFRAME' };
        redirectResponse = { tradeForm: { form } };
        const store = buildStore();

        await store.dispatch(requestSellTradeThunk({ quote: QUOTE })).unwrap();

        expect(mockSubmitRequestForm).toHaveBeenCalledWith(form);
    });

    it('does not submit a request form when the partner trade does not redirect', async () => {
        const store = buildStore();

        await store.dispatch(requestSellTradeThunk({ quote: QUOTE })).unwrap();

        expect(mockSubmitRequestForm).not.toHaveBeenCalled();
    });
});
