import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { gotoThunk } from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    type SellFormComposed,
    type TradingFormsState,
    getSellTradeFromQuote,
    sellFormActions,
    type sellThunks,
    tradingActions,
    tradingFormsReducer,
    tradingSellActions,
} from '@suite-common/trading';
import {
    mockBuyInfoCatalog,
    mockSellCatalog,
    mockSellFormValues,
    mockSellQuote,
    mockSellRequest,
    mockTradingQueryClient,
} from '@suite-common/trading/mocks';
import { type AccountKey } from '@suite-common/wallet-types';

import {
    type ContinueSellFormThunkDeps,
    type ContinueSellFormThunkState,
    continueSellFormThunk,
} from './continueSellFormThunk';

type SelectQuoteArgs = Parameters<typeof sellThunks.selectQuoteThunk>[0];

const mockSelectQuoteThunk = jest.fn((_args: SelectQuoteArgs) => () => undefined);

jest.mock('@suite-common/trading', () => ({
    ...jest.requireActual('@suite-common/trading'),
    sellThunks: {
        ...jest.requireActual('@suite-common/trading').sellThunks,
        selectQuoteThunk: (args: SelectQuoteArgs) => mockSelectQuoteThunk(args),
    },
}));

const ACCOUNT_KEY = 'test-account' as AccountKey;
const ESTIMATE_ADDRESS = 'estimate-address';
const QUOTE = mockSellQuote();
const COMPOSED: SellFormComposed = {
    selectedFee: 'normal',
    transaction: { fee: '1000', feePerByte: '2', bytes: 0 },
};
const { outputs, ...FORM_STATE_BASE } = mockSellFormValues();
const FORM_STATE = {
    ...FORM_STATE_BASE,
    outputs: outputs.map(output => ({ ...output, address: ESTIMATE_ADDRESS })),
};

type InitStoreParams = {
    report?: jest.Mock;
    hasQuotesRequest?: boolean;
};

const initStore = ({ report = jest.fn(), hasQuotesRequest = true }: InitStoreParams = {}) =>
    createTestCompositionRoot<ContinueSellFormThunkDeps, ContinueSellFormThunkState>({
        preloadedState: {
            tradingForms: [
                sellFormActions.opened(),
                sellFormActions.fractionApplied({ amount: '0.001', fractionButton: 'max' }),
                sellFormActions.quotesRequestDebounced(
                    hasQuotesRequest
                        ? { request: mockSellRequest, accountKey: ACCOUNT_KEY }
                        : undefined,
                ),
            ].reduce<TradingFormsState | undefined>(tradingFormsReducer, undefined),
        },
        reducer: state => {
            if (!state) {
                throw new Error('Expected preloaded sell state');
            }

            return state;
        },
        services: () => ({
            analytics: mockDesktopAnalytics(report),
            suiteRouterHistory: mockSuiteRouterHistory(),
            queryClient: mockTradingQueryClient({
                infoCatalog: mockBuyInfoCatalog,
                sellCatalog: mockSellCatalog('provider1'),
            }),
        }),
    }).services.store;

const runContinue = (store: ReturnType<typeof initStore>) =>
    store.dispatch(
        continueSellFormThunk({ quote: QUOTE, composed: COMPOSED, formState: FORM_STATE }),
    );

describe(continueSellFormThunk.typePrefix, () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    it('saves what the confirm screen reads and goes to it with the quote', async () => {
        const store = initStore();

        await runContinue(store);

        expect(store.getActions()).toEqual(
            expect.arrayContaining([
                tradingSellActions.saveQuoteRequest(mockSellRequest),
                tradingActions.saveComposedTransactionInfo({
                    selectedFee: COMPOSED.selectedFee,
                    composed: COMPOSED.transaction,
                }),
                tradingSellActions.saveFormValues(
                    expect.objectContaining({
                        outputs: [expect.objectContaining({ address: ESTIMATE_ADDRESS })],
                    }),
                ),
                tradingSellActions.setFormStep('PREVIEW'),
            ]),
        );
        expect(mockSelectQuoteThunk).toHaveBeenCalledWith(
            expect.objectContaining({ quote: getSellTradeFromQuote(QUOTE) }),
        );

        mockSelectQuoteThunk.mock.lastCall?.[0].nextStep();

        expect(store.getActions()).toContainEqual(
            expect.objectContaining({
                type: gotoThunk.pending.type,
                meta: expect.objectContaining({
                    arg: { routeName: 'wallet-trading-sell-confirm' },
                }),
            }),
        );
    });

    it('reports the sell event with the fraction button the amount came from', async () => {
        const report = jest.fn();

        await runContinue(initStore({ report }));

        expect(report).toHaveBeenCalledWith(
            expect.objectContaining({
                payload: {
                    action: 'continue',
                    step: 'sell-form',
                    cryptoLabel: 'BTC',
                    cryptoNetworkSymbol: 'btc',
                    cryptoContractAddress: undefined,
                    exchangeName: 'provider1',
                    receiveMethod: 'bankTransfer',
                    countryOfResidence: 'CZ',
                    fractionButton: '100%',
                },
            }),
        );
    });

    it('does nothing without a quotes request', async () => {
        const report = jest.fn();
        const store = initStore({ report, hasQuotesRequest: false });

        await runContinue(store);

        expect(report).not.toHaveBeenCalled();
        expect(mockSelectQuoteThunk).not.toHaveBeenCalled();
        expect(store.getActions().filter(tradingSellActions.saveFormValues.match)).toEqual([]);
    });
});
