import type { BuyTradeStatus, ExchangeTradeStatus, SellTradeStatus } from 'invity-api';

import { getBuyTrade, getExchangeTrade, getSellTrade } from '@suite-native/trading-fixtures';

import { getErrorStrFromThunkRejectedValue, getTradeStatusStep } from './utils';

describe('utils', () => {
    describe('getTradeStatusStep', () => {
        it.each([
            ['SUBMITTED', 'waiting'],
            ['WAITING_FOR_USER', 'waiting'],
            ['APPROVAL_PENDING', 'processing'],
            ['SUCCESS', 'success'],
            ['ERROR', 'error'],
            ['BLOCKED', 'error'],
            [undefined, undefined],
        ])('should return correct step for buy trade with %s status', (status, expectedStep) => {
            const trade = getBuyTrade({ status: status as BuyTradeStatus });
            expect(getTradeStatusStep(trade)).toBe(expectedStep);
        });

        it.each([
            ['CONVERTING', 'converting'],
            ['KYC', 'kyc'],
            ['ERROR', 'error'],
            ['SUCCESS', 'success'],
            ['APPROVAL_PENDING', 'sending'],
            [undefined, undefined],
        ])(
            'should return correct step for exchange trade with %s status',
            (status, expectedStep) => {
                const trade = getExchangeTrade({ status: status as ExchangeTradeStatus });
                expect(getTradeStatusStep(trade)).toBe(expectedStep);
            },
        );

        it.each([
            ['SEND_CRYPTO', 'pending'],
            ['SUCCESS', 'success'],
            ['ERROR', 'error'],
            ['BLOCKED', 'error'],
            ['CANCELLED', 'error'],
            ['REFUNDED', 'error'],
            [undefined, undefined],
        ])('should return correct step for sell trade with %s status', (status, expectedStep) => {
            const trade = getSellTrade({ status: status as SellTradeStatus });
            expect(getTradeStatusStep(trade)).toBe(expectedStep);
        });
    });

    describe('getErrorStrFromThunkRejectedValue', () => {
        it.each([
            [
                '[error]',
                {
                    error: { error: 'error', message: 'message' },
                },
            ],
            ['Error message', { error: { message: 'Error message' } }],
            ['Error message', new Error('Error message')],
            ['Just a string error', 'Just a string error'],
            ['Unknown error', { error: {} }],
            ['Unknown error', 42],
            [
                '[fee-levels-compose-failed]',
                {
                    type: 'composeFeeLevels/rejected',
                    payload: {
                        error: 'fee-levels-compose-failed',
                        message: 'Insufficient balance',
                    },
                    error: { message: 'Rejected' },
                },
            ],
            [
                'No selected quote found',
                {
                    type: 'composeTradingTransaction/rejected',
                    payload: 'No selected quote found',
                    error: { message: 'Rejected' },
                },
            ],
            [
                'Connection lost',
                { type: 'composeFeeLevels/rejected', error: { message: 'Connection lost' } },
            ],
            [
                '[enhance-transaction-failed]',
                { error: 'enhance-transaction-failed', message: 'Token not found' },
            ],
            ['[fee-levels-compose-failed]', { error: 'fee-levels-compose-failed' }],
        ])('should return %s when called with %o', (expected, input) => {
            expect(getErrorStrFromThunkRejectedValue(input)).toBe(expected);
        });
    });
});
