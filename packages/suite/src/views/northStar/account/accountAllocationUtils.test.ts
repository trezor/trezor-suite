import { toTokenAddress } from '@suite-common/tokens';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import {
    type AllocationAsset,
    formatAllocationPercent,
    getAccountAllocation,
} from './accountAllocationUtils';

const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');
const BASE = asNetworkSymbol('base');

const USDC_ON_ETHEREUM = toTokenAddress('0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48');
const USDT_ON_ETHEREUM = toTokenAddress('0xdac17f958d2ee523a2206206994597c13d831ec7');

type MockAssetParams = Partial<AllocationAsset> & {
    symbol: string;
    fiat: number | undefined;
};

const mockAsset = ({ symbol, fiat, ...rest }: MockAssetParams): AllocationAsset => ({
    key: `${rest.networkSymbol ?? ETH}/${symbol}`,
    networkSymbol: ETH,
    contractAddress: undefined,
    symbol,
    fiatValue: fiat === undefined ? undefined : new BigNumber(fiat),
    ...rest,
});

const bitcoin = (fiat: number) => mockAsset({ symbol: 'BTC', fiat, networkSymbol: BTC });
const ether = (fiat: number | undefined) => mockAsset({ symbol: 'ETH', fiat });
const usdc = (fiat: number) =>
    mockAsset({ symbol: 'USDC', fiat, contractAddress: USDC_ON_ETHEREUM });
const usdt = (fiat: number) =>
    mockAsset({ symbol: 'USDT', fiat, contractAddress: USDT_ON_ETHEREUM });

describe(getAccountAllocation.name, () => {
    it('orders the assets by their share of the value, largest first', () => {
        const allocation = getAccountAllocation([ether(25), bitcoin(60), usdc(15)]);

        expect(allocation?.segments.map(segment => [segment.key, segment.share])).toEqual([
            ['btc/BTC', 0.6],
            ['eth/ETH', 0.25],
            ['eth/USDC', 0.15],
        ]);
        expect(allocation?.observations).toEqual([]);
    });

    it('merges everything under 3% into Other', () => {
        const allocation = getAccountAllocation([bitcoin(600), ether(380), usdc(15), usdt(5)]);

        expect(allocation?.segments.map(({ kind, key }) => [kind, key])).toEqual([
            ['asset', 'btc/BTC'],
            ['asset', 'eth/ETH'],
            ['other', 'other'],
        ]);
        expect(allocation?.segments[2]?.share).toBeCloseTo(0.02);
    });

    it('keeps at most five segments, the last of them Other when assets are left over', () => {
        const allocation = getAccountAllocation(
            ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map(symbol => mockAsset({ symbol, fiat: 10 })),
        );

        expect(allocation?.segments).toHaveLength(5);
        expect(allocation?.segments[4]).toMatchObject({ kind: 'other' });
        expect(allocation?.segments[4]?.share).toBeCloseTo(3 / 7);
    });

    it('uses all five segments for assets when nothing is left over', () => {
        const allocation = getAccountAllocation(
            ['A', 'B', 'C', 'D', 'E'].map(symbol => mockAsset({ symbol, fiat: 10 })),
        );

        expect(allocation?.segments.map(({ kind }) => kind)).toEqual(Array(5).fill('asset'));
    });

    it('names the network of a token, and of a coin whose symbol is on two networks', () => {
        const allocation = getAccountAllocation([
            bitcoin(50),
            ether(30),
            mockAsset({ symbol: 'ETH', fiat: 10, networkSymbol: BASE }),
            usdc(10),
        ]);

        expect(
            allocation?.segments.map(segment =>
                segment.kind === 'asset' ? [segment.key, segment.isNetworkShown] : [],
            ),
        ).toEqual([
            ['btc/BTC', false],
            ['eth/ETH', true],
            ['base/ETH', true],
            ['eth/USDC', true],
        ]);
    });

    it('says when one asset is at least 70% of the account', () => {
        expect(getAccountAllocation([bitcoin(82), ether(18)])?.observations).toEqual([
            { kind: 'concentration', networkSymbol: BTC, contractAddress: undefined, percent: 82 },
        ]);
        expect(getAccountAllocation([bitcoin(69), ether(31)])?.observations).toEqual([]);
    });

    it('says when at least half of the account is in stablecoins', () => {
        expect(getAccountAllocation([usdc(30), usdt(25), ether(45)])?.observations).toEqual([
            { kind: 'stablecoins', percent: 55 },
        ]);
    });

    it('counts the assets without a price', () => {
        expect(
            getAccountAllocation([bitcoin(50), usdc(50), ether(undefined)])?.observations,
        ).toEqual([
            { kind: 'stablecoins', percent: 50 },
            { kind: 'unpriced', count: 1 },
        ]);
    });

    it('gives at most two observations', () => {
        const allocation = getAccountAllocation([usdc(90), bitcoin(10), ether(undefined)]);

        expect(allocation?.observations.map(({ kind }) => kind)).toEqual([
            'concentration',
            'stablecoins',
        ]);
    });

    it('gives nothing for an account with fewer than two priced assets', () => {
        expect(getAccountAllocation([])).toBeUndefined();
        expect(getAccountAllocation([bitcoin(100)])).toBeUndefined();
        expect(getAccountAllocation([bitcoin(100), ether(undefined)])).toBeUndefined();
        expect(getAccountAllocation([bitcoin(100), ether(0)])).toBeUndefined();
    });
});

describe(formatAllocationPercent.name, () => {
    it('rounds to whole percent and never prints a sliver as nothing', () => {
        expect(formatAllocationPercent(0.826)).toBe('83%');
        expect(formatAllocationPercent(0.004)).toBe('<1%');
        expect(formatAllocationPercent(0)).toBe('0%');
    });
});
