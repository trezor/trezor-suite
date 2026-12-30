import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import { mockStakingProductDescriptor } from '@suite-common/earn-staking-common/mocks';
import { toTokenAddress } from '@suite-common/tokens';
import { type EarnFiatValuation } from '@suite-common/wallet-core';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import {
    type EarnStakingOpportunity,
    getEarnFiatAmountsByAsset,
    getYieldEarnOpportunities,
    groupEarnOpportunitiesByAsset,
} from './earnAssets';

const eth = asNetworkSymbol('eth');
const base = asNetworkSymbol('base');
const WETH = '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2';
const WETH_ON_BASE = '0x4200000000000000000000000000000000000006';
const USDC = '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48';
const USDC_ON_BASE = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';

type VaultParams = {
    id: string;
    network: string;
    address: string;
    symbol: string;
    name: string;
    rate: number;
    coinGeckoId?: string;
};

const createVault = ({ id, network, rate, ...token }: VaultParams) =>
    ({ id, network, rewardRate: { total: rate }, token }) as unknown as YieldDtoV2;

const vaults = [
    createVault({
        id: 'usdc-eth',
        network: 'ethereum',
        address: USDC.toLowerCase(),
        symbol: 'USDC',
        name: 'USD Coin',
        rate: 0.0368,
        coinGeckoId: 'usd-coin',
    }),
    createVault({
        id: 'usdc-base',
        network: 'base',
        address: USDC_ON_BASE,
        symbol: 'USDC',
        name: 'USD Coin',
        rate: 0.0537,
        coinGeckoId: 'usd-coin',
    }),
    createVault({
        id: 'weth-eth',
        network: 'ethereum',
        address: WETH,
        symbol: 'WETH',
        name: 'WETH',
        rate: 0.0127,
    }),
    createVault({
        id: 'weth-base',
        network: 'base',
        address: WETH_ON_BASE,
        symbol: 'WETH',
        name: 'WETH',
        rate: 0.0171,
    }),
    createVault({
        id: 'unknown-network',
        network: 'unknown',
        address: USDC,
        symbol: 'USDC',
        name: 'USD Coin',
        rate: 0.2,
        coinGeckoId: 'usd-coin',
    }),
];

const descriptor = mockStakingProductDescriptor();
const ethStaking: EarnStakingOpportunity = {
    kind: 'staking',
    id: descriptor.id,
    networkSymbol: eth,
    rate: 2.92,
    rateKind: 'apy',
    descriptor,
};

describe(groupEarnOpportunitiesByAsset.name, () => {
    it('lists staking and wrapped-native vaults of every network under the native asset', () => {
        const assets = groupEarnOpportunitiesByAsset([
            ethStaking,
            ...getYieldEarnOpportunities(vaults),
        ]);

        expect(
            assets.map(({ key, symbol, networkSymbol, opportunities, bestOpportunity }) => ({
                key,
                symbol,
                networkSymbol,
                ids: opportunities.map(({ id }) => id),
                best: bestOpportunity.id,
            })),
        ).toEqual([
            {
                key: 'eth',
                symbol: 'ETH',
                networkSymbol: 'eth',
                ids: [descriptor.id, 'weth-eth', 'weth-base'],
                best: descriptor.id,
            },
            {
                key: 'usd-coin',
                symbol: 'USDC',
                networkSymbol: 'eth',
                ids: ['usdc-eth', 'usdc-base'],
                best: 'usdc-base',
            },
        ]);
    });

    it('takes the first opportunity as the best one while no rate is known', () => {
        const [asset] = groupEarnOpportunitiesByAsset([
            { ...ethStaking, rate: null },
            { ...ethStaking, id: 'second', rate: null },
        ]);

        expect(asset?.bestOpportunity.id).toBe(descriptor.id);
    });
});

describe(getEarnFiatAmountsByAsset.name, () => {
    const valuation = (
        symbol: NetworkSymbol,
        amount: number | null,
        tokenAddress?: string,
    ): EarnFiatValuation => ({
        tickerId: {
            symbol,
            ...(tokenAddress === undefined ? {} : { tokenAddress: toTokenAddress(tokenAddress) }),
        },
        fiatAmount: amount === null ? null : asBaseCurrencyAmount(new BigNumber(amount)),
    });

    it('sums the positions of an asset over products and networks, the largest first', () => {
        const amounts = getEarnFiatAmountsByAsset(
            [
                valuation(eth, 100),
                valuation(eth, 700, USDC),
                valuation(base, 25, WETH_ON_BASE),
                valuation(base, 50, USDC_ON_BASE),
                valuation(asNetworkSymbol('sol'), null),
            ],
            getYieldEarnOpportunities(vaults),
        );

        expect(amounts.map(({ key, fiatAmount }) => ({ key, fiatAmount }))).toEqual([
            { key: 'usd-coin', fiatAmount: '750' },
            { key: 'eth', fiatAmount: '125' },
        ]);
    });
});
