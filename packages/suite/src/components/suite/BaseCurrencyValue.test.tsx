import '@suite-common/test-utils/globalOverrides';

import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type CoinDefinitionsDataRootState } from '@suite-common/token-definitions';
import { toTokenAddress } from '@suite-common/tokens';
import { type CurrentRate, asTimestamp } from '@suite-common/wallet-types';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { BaseCurrencyValue } from './BaseCurrencyValue';
import { type MockSuiteState, mockInitialAppState } from '../../../mocks/mockInitialAppState';

const ethereum = asNetworkSymbol('eth');
const TOKEN = toTokenAddress('0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48');

type State = Omit<MockSuiteState, 'tokenDefinitions'> & CoinDefinitionsDataRootState;

const loadingRate: CurrentRate = {
    lastTickerTimestamp: asTimestamp(1700000000000),
    lastSuccessfulFetchTimestamp: asTimestamp(1700000000000),
    isLoading: true,
    error: null,
    ticker: { symbol: ethereum, tokenAddress: TOKEN },
};

const loadedRate: CurrentRate = {
    ...loadingRate,
    isLoading: false,
    rate: 2,
    usdRate: 2,
    lastTickerTimestamp: asTimestamp(1700000000123),
};

const getState = (rate: CurrentRate): State => ({
    ...mockInitialAppState,
    tokenDefinitions: { [ethereum]: { coin: { data: [TOKEN] } } },
    wallet: {
        ...mockInitialAppState.wallet,
        fiat: {
            ...mockInitialAppState.wallet.fiat,
            current: {
                [getFiatRateKey(ethereum, 'usd', TOKEN)]: rate,
            },
        },
    },
});

const renderValue = (element: React.ReactElement, rate: CurrentRate) => {
    const { services } = createTestCompositionRoot<void, State>({
        preloadedState: getState(rate),
    });

    return renderWithProviders(services, element);
};

const isSkeletonShown = (container: HTMLElement) =>
    container.querySelector('[data-component="Skeleton"]') !== null;

describe('BaseCurrencyValue', () => {
    it.each<{ description: string; rate: CurrentRate; isLoading: boolean; expected: boolean }>([
        {
            description: 'shows the skeleton while the rate loads',
            rate: loadingRate,
            isLoading: false,
            expected: true,
        },
        {
            description: 'hides the skeleton when the rate fetch failed',
            rate: { ...loadingRate, error: 'failed' },
            isLoading: true,
            expected: false,
        },
    ])('$description', ({ rate, isLoading, expected }) => {
        const { container } = renderValue(
            <BaseCurrencyValue
                amount="1"
                symbol={ethereum}
                tokenAddress={TOKEN}
                showLoadingSkeleton
                isLoading={isLoading}
            />,
            rate,
        );

        expect(isSkeletonShown(container)).toBe(expected);
    });

    it('passes the ticker timestamp to children', () => {
        const children = jest.fn(() => null);

        renderValue(
            <BaseCurrencyValue amount="1" symbol={ethereum} tokenAddress={TOKEN}>
                {children}
            </BaseCurrencyValue>,
            loadedRate,
        );

        expect(children).toHaveBeenLastCalledWith(
            expect.objectContaining({ timestamp: 1700000000123 }),
        );
    });

    it('converts historic values with the historic rate', () => {
        const { container } = renderValue(
            <BaseCurrencyValue
                amount="1"
                symbol={ethereum}
                tokenAddress={TOKEN}
                historicRate={3}
                useHistoricRate
            />,
            loadedRate,
        );

        expect(container.textContent).toContain('3.00');
        expect(container.textContent).not.toContain('2.00');
    });
});
