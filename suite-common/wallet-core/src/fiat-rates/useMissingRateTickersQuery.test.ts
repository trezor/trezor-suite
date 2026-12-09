/**
 * @jest-environment jsdom
 */
import { useQuery } from '@suite-common/react-query';
import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import { toTokenAddress } from '@suite-common/tokens';
import { type TickerId } from '@suite-common/wallet-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type DispatchDep } from '@trezor/redux-utils';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import { walletCoreQueryKeys } from '../queryKeys';
import { updateFiatRatesThunk } from './fiatRatesThunks';
import { useMissingRateTickersQuery } from './useMissingRateTickersQuery';

jest.mock('@suite-common/react-query', () => ({
    ...jest.requireActual('@suite-common/react-query'),
    useQuery: jest.fn(query => query),
}));

jest.mock('./fiatRatesThunks', () => ({
    updateFiatRatesThunk: jest.fn(payload => ({
        type: 'updateFiatRatesThunk',
        payload,
    })),
}));

const mockUseQuery = jest.mocked(useQuery);
const mockUpdateFiatRatesThunk = jest.mocked(updateFiatRatesThunk);

const missingRateTickers: TickerId[] = [
    {
        symbol: asNetworkSymbol('eth'),
        tokenAddress: toTokenAddress('0x0000000000000000000000000000000000000001'),
    },
];

const renderUseMissingRateTickersQuery = (dispatch = jest.fn()) => {
    const { services } = createTestCompositionRoot<void, unknown>({ preloadedState: {} });
    services.store.dispatch = dispatch;

    return renderHookWithStoreProvider(
        () =>
            useMissingRateTickersQuery({
                missingRateTickers,
                baseCurrencyCode: 'usd',
            }),
        { services },
    );
};

// The key leaves the dispatch out, so any dispatch builds the hook's key.
const mockDispatchDep: DispatchDep = createMockDispatch({ getState: () => ({}), extra: undefined });

describe('useMissingRateTickersQuery', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('disables the query when there are no missing rate tickers', () => {
        const { services } = createTestCompositionRoot<void, unknown>({ preloadedState: {} });

        renderHookWithStoreProvider(
            () =>
                useMissingRateTickersQuery({
                    missingRateTickers: [],
                    baseCurrencyCode: 'usd',
                }),
            { services },
        );

        expect(mockUseQuery).toHaveBeenCalledWith(
            expect.objectContaining({
                queryKey: walletCoreQueryKeys.missingRateTickers([], 'usd', mockDispatchDep)
                    .queryKey,
                enabled: false,
            }),
        );
    });

    it('fetches missing token fiat rates with forced token fetching', async () => {
        const unwrap = jest.fn().mockResolvedValue(undefined);
        const dispatch = jest.fn(() => ({ unwrap }));

        renderUseMissingRateTickersQuery(dispatch);

        const queryParams = mockUseQuery.mock.calls[mockUseQuery.mock.calls.length - 1]?.[0] as
            | { queryKey: unknown; queryFn: (context: { queryKey: unknown }) => Promise<unknown> }
            | undefined;

        expect(mockUseQuery).toHaveBeenCalledWith(expect.objectContaining({ enabled: true }));
        await queryParams?.queryFn({ queryKey: queryParams.queryKey });
        expect(mockUpdateFiatRatesThunk).toHaveBeenCalledWith({
            tickers: missingRateTickers,
            baseCurrencyCode: 'usd',
            rateType: 'current',
            fetchAttemptTimestamp: expect.any(Number),
            forceFetchToken: true,
        });
        expect(dispatch).toHaveBeenCalledWith({
            type: 'updateFiatRatesThunk',
            payload: expect.objectContaining({
                tickers: missingRateTickers,
                baseCurrencyCode: 'usd',
                rateType: 'current',
                forceFetchToken: true,
            }),
        });
        expect(unwrap).toHaveBeenCalledTimes(1);
    });
});
