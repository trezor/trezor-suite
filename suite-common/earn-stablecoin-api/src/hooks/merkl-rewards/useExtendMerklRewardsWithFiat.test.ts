import { toTokenAddress } from '@suite-common/tokens';
import { type RatesByKey, asTimestamp } from '@suite-common/wallet-types';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { extendMerklRewardsWithFiat } from './useExtendMerklRewardsWithFiat';
import { type MerklChainsRewards } from './useGetMerklRewards';

const ETH = asNetworkSymbol('eth');
const TOKEN_ADDRESS = toTokenAddress('0x0000000000000000000000000000000000000001');

const fiatRates: RatesByKey = {
    [getFiatRateKey(ETH, 'usd', TOKEN_ADDRESS)]: {
        rate: 2,
        lastTickerTimestamp: asTimestamp(0),
        lastSuccessfulFetchTimestamp: asTimestamp(0),
        isLoading: false,
        error: null,
        ticker: { symbol: ETH, tokenAddress: TOKEN_ADDRESS },
    },
};

type CreateChainsRewardsParams = Pick<
    MerklChainsRewards[number]['rewards'][number],
    'claimed' | 'pending' | 'claimable'
>;

const createChainsRewards = (reward: CreateChainsRewardsParams): MerklChainsRewards => [
    {
        chainId: 1,
        address: '0x00000000000000000000000000000000000000aa',
        rewards: [
            {
                ...reward,
                root: '0xroot',
                amount: '10000000',
                token: { address: TOKEN_ADDRESS, chainId: 1, symbol: 'USDC', decimals: 6 },
                proofs: [],
            },
        ],
        totalClaimable: reward.claimable,
    },
];

describe('extendMerklRewardsWithFiat', () => {
    it.each([
        {
            description: 'without pending rewards',
            reward: { claimed: '4000000', pending: '0', claimable: '6000000' },
            expected: { claimable: '6000000', fiat: '12' },
        },
        {
            description: 'with pending rewards',
            reward: { claimed: '4000000', pending: '1000000', claimable: '5000000' },
            expected: { claimable: '6000000', fiat: '12' },
        },
        {
            description: 'with more pending than claimable rewards',
            reward: { claimed: '4000000', pending: '7000000', claimable: '0' },
            expected: { claimable: '6000000', fiat: '12' },
        },
        {
            description: 'after everything was claimed',
            reward: { claimed: '10000000', pending: '1000000', claimable: '0' },
            expected: { claimable: '0', fiat: '0' },
        },
    ])('returns the amount the claim pays $description', ({ reward, expected }) => {
        const { chainsRewardsWithFiat } = extendMerklRewardsWithFiat(
            createChainsRewards(reward),
            'usd',
            fiatRates,
        );
        const extendedReward = chainsRewardsWithFiat[0]?.rewards[0];

        expect(extendedReward?.claimable.toFixed()).toBe(expected.claimable);
        expect(extendedReward?.fiat.claimable?.toFixed()).toBe(expected.fiat);
    });
});
