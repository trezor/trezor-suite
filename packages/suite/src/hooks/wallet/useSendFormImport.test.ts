import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import { asNetworkSymbol, getNetwork } from '@suite-common/wallet-config';
import { updateFiatRatesThunk } from '@suite-common/wallet-core';
import { type RatesByKey, type Timestamp } from '@suite-common/wallet-types';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { type BaseCurrencyCode } from '@trezor/blockchain-link-types';

import { useSendFormImport } from './useSendFormImport';
import { type MockSuiteState, mockInitialAppState } from '../../../mocks/mockInitialAppState';

const OPEN_MODAL_ACTION_TYPE = 'mock/openDeferredModal';
const UPDATE_FIAT_RATES_ACTION_TYPE = 'mock/updateFiatRates';

jest.mock('@suite/modal', () => ({
    __esModule: true,
    ...jest.requireActual('@suite/modal'),
    openDeferredModal: () => ({ type: 'mock/openDeferredModal' }),
}));

jest.mock('@suite-common/wallet-core', () => {
    const actual = jest.requireActual('@suite-common/wallet-core');

    return {
        __esModule: true,
        ...actual,
        updateFiatRatesThunk: Object.assign(
            (args: unknown) => ({ type: 'mock/updateFiatRates', args }),
            { fulfilled: actual.updateFiatRatesThunk.fulfilled },
        ),
    };
});

type UpdateFiatRatesArgs = Parameters<typeof updateFiatRatesThunk>[0];

const btc = getNetwork(asNetworkSymbol('btc'));
const ADDRESS = 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq';
const NOW = 1_764_300_000_000;
const TWO_WEEKS_MS = 14 * 24 * 60 * 60 * 1000;

const mockCachedRate = (currency: BaseCurrencyCode, rate: number): RatesByKey => ({
    [getFiatRateKey(btc.symbol, currency)]: {
        rate,
        lastTickerTimestamp: (NOW - TWO_WEEKS_MS) as Timestamp,
        lastSuccessfulFetchTimestamp: (NOW - TWO_WEEKS_MS) as Timestamp,
        isLoading: false,
        error: null,
        ticker: { symbol: btc.symbol },
    },
});

type CsvRow = { address: string; amount: string; currency: string };

const createDispatch = (csvRows: CsvRow[], freshRates: Partial<Record<string, number>>) =>
    jest.fn(action => {
        if (action.type === OPEN_MODAL_ACTION_TYPE) return Promise.resolve(csvRows);

        if (action.type === UPDATE_FIAT_RATES_ACTION_TYPE) {
            const { args }: { args: UpdateFiatRatesArgs } = action;
            const rate = freshRates[args.baseCurrencyCode];
            const tickerResult: PromiseSettledResult<{
                rate: number;
                lastTickerTimestamp: Timestamp;
            }> =
                rate === undefined
                    ? { status: 'rejected', reason: 'Failed to fetch fiat rates' }
                    : {
                          status: 'fulfilled',
                          value: { rate, lastTickerTimestamp: NOW as Timestamp },
                      };

            return Promise.resolve(
                updateFiatRatesThunk.fulfilled([tickerResult], 'mock-request-id', args),
            );
        }

        return action;
    });

const renderUseSendFormImport = (dispatch: jest.Mock, currentRates?: RatesByKey) => {
    const { services } = createTestCompositionRoot<void, MockSuiteState>({
        preloadedState: mockInitialAppState,
    });
    services.store.dispatch = dispatch;

    return renderHookWithStoreProvider(
        () =>
            useSendFormImport({
                network: btc,
                tokens: undefined,
                localCurrencyOption: { value: 'usd', label: 'USD' },
                currentRates,
            }),
        { services },
    );
};

const getRequestedCurrencies = (dispatch: jest.Mock) =>
    dispatch.mock.calls
        .map(([action]) => action)
        .filter(action => action.type === UPDATE_FIAT_RATES_ACTION_TYPE)
        .map(action => (action.args as UpdateFiatRatesArgs).baseCurrencyCode);

describe('useSendFormImport', () => {
    it('prices csv fiat lines with a rate fetched at import time, not a stored one', async () => {
        const dispatch = createDispatch([{ address: ADDRESS, amount: '100', currency: 'EUR' }], {
            eur: 50_000,
        });
        const { result } = renderUseSendFormImport(dispatch, mockCachedRate('eur', 62_377));

        const outputs = await result.current.importTransaction();

        expect(getRequestedCurrencies(dispatch)).toEqual(['eur']);
        expect(outputs?.[0]).toMatchObject({
            address: ADDRESS,
            fiat: '100',
            currency: { value: 'eur', label: 'EUR' },
        });
        // 100 EUR at 50 000 EUR/BTC
        expect(outputs?.[0]?.amount).toBe('0.00200000');
    });

    it('fetches each fiat currency once and skips the crypto currency', async () => {
        const dispatch = createDispatch(
            [
                { address: ADDRESS, amount: '100', currency: 'EUR' },
                { address: ADDRESS, amount: '50', currency: 'eur' },
                { address: ADDRESS, amount: '20', currency: 'USD' },
                { address: ADDRESS, amount: '0.1', currency: 'BTC' },
            ],
            { eur: 50_000, usd: 58_000 },
        );
        const { result } = renderUseSendFormImport(dispatch);

        const outputs = await result.current.importTransaction();

        expect(getRequestedCurrencies(dispatch)).toEqual(['eur', 'usd']);
        expect(outputs?.map(output => output.fiat)).toEqual(['100', '50', '20', '']);
    });

    it('leaves the amount empty when the fresh rate cannot be fetched', async () => {
        const dispatch = createDispatch([{ address: ADDRESS, amount: '100', currency: 'EUR' }], {});
        const { result } = renderUseSendFormImport(dispatch, mockCachedRate('eur', 62_377));

        const outputs = await result.current.importTransaction();

        expect(outputs?.[0]?.amount).toBe('');
    });
});
