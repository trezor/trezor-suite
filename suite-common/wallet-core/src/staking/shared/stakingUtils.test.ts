import { asNetworkSymbol } from '@trezor/network-module-types';

import { getMaxStakeAmountFixture } from './__fixtures__/stakingUtils';
import { getMaxStakeAmount, getStakingLimitsByNetworkSymbol } from './stakingUtils';

// The stake and unstake forms of both platforms validate amounts against these limits until the
// write side moves onto the products in Phase 3.
describe('getStakingLimitsByNetworkSymbol', () => {
    const ETHEREUM_LIMITS = {
        MIN_AMOUNT_FOR_STAKING: '0.01',
        MIN_AMOUNT_FOR_STAKING_DASHBOARD: '0.01',
        MAX_AMOUNT_FOR_STAKING: '1000000',
        MIN_FOR_WITHDRAWALS: '0.005',
        MIN_BALANCE_FOR_FEE_BUFFER: '0.005',
        MIN_BALANCE_FOR_STAKING: '0.015',
    };
    // Hoodi's pool takes a stake from 0.1 ETH where mainnet takes it from 0.01 ETH.
    const HOODI_LIMITS = {
        ...ETHEREUM_LIMITS,
        MIN_AMOUNT_FOR_STAKING: '0.1',
        MIN_AMOUNT_FOR_STAKING_DASHBOARD: '0.1',
        MIN_BALANCE_FOR_STAKING: '0.105',
    };
    const SOLANA_LIMITS = {
        MIN_AMOUNT_FOR_STAKING: '1',
        MIN_AMOUNT_FOR_STAKING_DASHBOARD: '1',
        MAX_AMOUNT_FOR_STAKING: '10000000',
        MIN_FOR_WITHDRAWALS: '0.02',
        MIN_BALANCE_FOR_FEE_BUFFER: '0.005',
        MIN_BALANCE_FOR_STAKING: '1.02',
    };

    it.each([
        { symbol: 'eth', limits: ETHEREUM_LIMITS },
        { symbol: 'thod', limits: HOODI_LIMITS },
        { symbol: 'sol', limits: SOLANA_LIMITS },
        { symbol: 'dsol', limits: SOLANA_LIMITS },
        {
            symbol: 'ada',
            limits: {
                MIN_AMOUNT_FOR_STAKING: '0',
                MIN_AMOUNT_FOR_STAKING_DASHBOARD: '2',
                MAX_AMOUNT_FOR_STAKING: '72000000',
                MIN_FOR_WITHDRAWALS: '0',
                MIN_BALANCE_FOR_FEE_BUFFER: '0',
                MIN_BALANCE_FOR_STAKING: '0',
            },
        },
        {
            symbol: 'trx',
            limits: {
                MIN_AMOUNT_FOR_STAKING: '1',
                MIN_AMOUNT_FOR_STAKING_DASHBOARD: '1',
                MAX_AMOUNT_FOR_STAKING: '1000000000',
                MIN_FOR_WITHDRAWALS: '0.01',
                MIN_BALANCE_FOR_FEE_BUFFER: '5',
                MIN_BALANCE_FOR_STAKING: '1.01',
            },
        },
        { symbol: 'btc', limits: null },
    ])('returns the $symbol limits', ({ symbol, limits }) => {
        const stakingLimits = getStakingLimitsByNetworkSymbol(asNetworkSymbol(symbol));

        expect(
            stakingLimits &&
                Object.fromEntries(
                    Object.entries(stakingLimits).map(([key, value]) => [key, value.toFixed()]),
                ),
        ).toEqual(limits);
    });
});

describe('getMaxStakeAmount', () => {
    getMaxStakeAmountFixture.forEach(test => {
        it(test.description, () => {
            const result = getMaxStakeAmount({
                balance: test.args.balance,
                symbol: test.args.symbol,
            });
            expect(result).toEqual(test.result);
        });
    });
});
