import {
    mockWalletAccount,
    networkSpecificDefaultEthereum,
} from '@suite-common/wallet-types/mocks';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { asGetter, createMockDeps } from '@trezor/dependency-injection';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type RequestAccountFiatRatesDeps,
    createRequestAccountFiatRates,
} from './createRequestAccountFiatRates';

const ETH = asNetworkSymbol('eth');
const USD = 'usd' as BaseCurrencyCode;

const ETH_ACCOUNT = mockWalletAccount(
    {
        symbol: ETH,
        descriptor: asAccountDescriptor('eth1'),
    },
    networkSpecificDefaultEthereum,
);

const createDeps = (overrides: Partial<RequestAccountFiatRatesDeps> = {}) => {
    const { defaultRateTypes = ['current'], ...rest } = overrides;

    return {
        ...createMockDeps<Omit<RequestAccountFiatRatesDeps, 'defaultRateTypes'>>({
            fiatRatesFetcher: { fetchTickers: () => Promise.resolve() },
            getBaseCurrency: asGetter(() => USD),
            getAccountTickersToBeUpdated: asGetter(() => [{ symbol: ETH }]),
            ...rest,
        }),
        // createMockDeps recursively converts arrays to plain objects.
        defaultRateTypes,
    };
};

describe('createRequestAccountFiatRates', () => {
    it('fetches tickers of the given account in the base currency', async () => {
        const deps = createDeps();

        await createRequestAccountFiatRates(deps)({ account: ETH_ACCOUNT });

        expect(deps.getAccountTickersToBeUpdated).toHaveBeenCalledWith(
            ETH_ACCOUNT,
            expect.any(Number),
            USD,
            'current',
        );
        expect(deps.fiatRatesFetcher.fetchTickers).toHaveBeenCalledWith({
            tickers: [{ symbol: ETH }],
            localCurrency: USD,
            rateType: 'current',
        });
    });

    it('fetches every defaultRateType', async () => {
        const deps = createDeps({ defaultRateTypes: ['current', 'lastWeek'] });

        await createRequestAccountFiatRates(deps)({ account: ETH_ACCOUNT });

        expect(deps.fiatRatesFetcher.fetchTickers).toHaveBeenCalledTimes(2);
    });
});
