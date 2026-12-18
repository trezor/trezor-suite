import { asNetworkSymbol } from '@trezor/network-module-types';

import { type YieldFlowDisplayToken, type YieldFlowToken } from '../yieldTypes';
import { getYieldWithdrawCompletedValues } from './yieldWithdrawCompletedValues';

type Params = Parameters<typeof getYieldWithdrawCompletedValues>[0];

const ethSymbol = asNetworkSymbol('eth');

const token: YieldFlowToken = {
    networkSymbol: ethSymbol,
    symbol: 'WETH',
    decimals: 18,
    contractAddress: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
    balance: '5',
};

const receiptToken: YieldFlowDisplayToken = {
    networkSymbol: ethSymbol,
    symbol: 'trSHETHp',
    decimals: 18,
    contractAddress: '0x1111111111111111111111111111111111111111',
};

// 1 share (trSHETHp) is worth 1.05 WETH.
const pricePerShareState: Params['pricePerShareState'] = {
    price: '1.05',
    shareToken: { symbol: 'trSHETHp', network: 'ethereum', name: 'trSHETHp', decimals: 18 },
    quoteToken: { symbol: 'WETH', network: 'ethereum', name: 'Wrapped Ether', decimals: 18 },
};

const base = {
    networkSymbol: ethSymbol,
    token,
    receiptToken,
    pricePerShareState,
} satisfies Omit<Params, 'operation' | 'completedAmount' | 'unwrappedAmount'>;

describe('getYieldWithdrawCompletedValues', () => {
    it('preserves the requested WETH amount when the share price is unavailable', () => {
        const result = getYieldWithdrawCompletedValues({
            ...base,
            operation: 'withdraw',
            completedAmount: '2.1',
            pricePerShareState: undefined,
            unwrappedAmount: null,
        });

        expect(result).toEqual({
            input: { token: receiptToken, amount: '2.1' },
            output: { token, amount: '2.1' },
        });
    });

    it.each([
        { operation: 'redeem', completedAmount: '2' },
        { operation: 'withdraw', completedAmount: '2.1' },
    ] as const)(
        'shows receipt shares sent and WETH received for $operation',
        ({ operation, completedAmount }) => {
            const result = getYieldWithdrawCompletedValues({
                ...base,
                operation,
                completedAmount,
                unwrappedAmount: null,
            });

            expect(result).toEqual({
                input: { token: receiptToken, amount: '2' },
                output: { token, amount: '2.1' },
            });
        },
    );

    it.each([
        { operation: 'redeem', completedAmount: '2', price: undefined },
        { operation: 'withdraw', completedAmount: '2.1', price: pricePerShareState },
    ] as const)(
        'shows the actual unwrapped ETH after $operation',
        ({ operation, completedAmount, price }) => {
            const result = getYieldWithdrawCompletedValues({
                ...base,
                operation,
                completedAmount,
                pricePerShareState: price,
                unwrappedAmount: '2.08',
            });

            expect(result).toEqual({
                input: { token: receiptToken, amount: '2' },
                output: {
                    token: { networkSymbol: ethSymbol, symbol: 'ETH', decimals: 18 },
                    amount: '2.08',
                },
            });
        },
    );
});
