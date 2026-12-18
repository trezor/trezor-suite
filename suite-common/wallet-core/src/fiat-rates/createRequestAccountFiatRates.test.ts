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
            getAccountTickersToBeUpdated: asGetter(() => [{ symbol: ETH }]),
            ...rest,
        }),
        // createMockDeps recursively converts arrays to plain objects.
        defaultRateTypes,
    };
};

describe('createRequestAccountFiatRates', () => {
    it('fetches tickers of the given account', async () => {
        const deps = createDeps();

        await createRequestAccountFiatRates(deps)({
            account: ETH_ACCOUNT,
            localCurrency: USD,
            rateType: 'current',
        });

        expect(deps.getAccountTickersToBeUpdated).toHaveBeenCalledWith(
            ETH_ACCOUNT,
            expect.any(Number),
            USD,
            'current',
        );
        expect(deps.fiatRatesFetcher.fetchTickers).toHaveBeenCalledWith(
            [{ symbol: ETH }],
            USD,
            'current',
        );
    });

    it('fetches every defaultRateType when rateType is omitted', async () => {
        const deps = createDeps({ defaultRateTypes: ['current', 'lastWeek'] });

        await createRequestAccountFiatRates(deps)({ account: ETH_ACCOUNT, localCurrency: USD });

        expect(deps.fiatRatesFetcher.fetchTickers).toHaveBeenCalledTimes(2);
    });
});
