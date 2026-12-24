import { sellUtilsFixtures } from './__fixtures__/sellUtils';
import { sellUtils } from './sellUtils';
import { mockSellFiatTrade } from '../../../mocks/mockSellFiatTrade';

describe('sellUtils', () => {
    describe('getAmountLimits', () => {
        const currency = 'bitcoin';

        it.each([
            [
                'should return undefined when found at least one correct quote for sending request in fiat',
                sellUtilsFixtures.QUOTE_REQUEST_FIAT,
                sellUtilsFixtures.MIN_MAX_QUOTES_OK,
                undefined,
            ],
            [
                'should return undefined when found at least one correct quote for sending request in crypto',
                sellUtilsFixtures.QUOTE_REQUEST_CRYPTO,
                sellUtilsFixtures.MIN_MAX_QUOTES_OK,
                undefined,
            ],
            [
                'should return amountLimits with minCrypto when all quotes are below minimum for sending request in fiat',
                sellUtilsFixtures.QUOTE_REQUEST_FIAT,
                sellUtilsFixtures.MIN_MAX_QUOTES_LOW,
                {
                    currency: 'EUR',
                    minFiat: '20',
                },
            ],
            [
                'should return amountLimits with minCrypto when all quotes are below minimum for sending request in crypto',
                sellUtilsFixtures.QUOTE_REQUEST_CRYPTO,
                sellUtilsFixtures.MIN_MAX_QUOTES_LOW,
                {
                    currency: 'bitcoin',
                    minCrypto: '0.002',
                },
            ],
            [
                'should return amountLimits with maxCrypto when all quotes are above maximum for sending request in fiat',
                sellUtilsFixtures.QUOTE_REQUEST_FIAT,
                sellUtilsFixtures.MIN_MAX_QUOTES_HIGH,
                {
                    currency: 'EUR',
                    maxFiat: '17045',
                },
            ],
            [
                'should return amountLimits with maxCrypto when all quotes are above maximum for sending request in crypto',
                sellUtilsFixtures.QUOTE_REQUEST_CRYPTO,
                sellUtilsFixtures.MIN_MAX_QUOTES_HIGH,
                {
                    currency: 'bitcoin',
                    maxCrypto: '1.67212968',
                },
            ],
        ])('%s', (_m, request, quotes, expectedResult) => {
            const amountLimits = sellUtils.getAmountLimits({ request, quotes, currency });

            expect(amountLimits).toStrictEqual(expectedResult);
        });
    });

    describe('getStatusMessage', () => {
        it.each([
            ['PENDING' as const, 'TR_SELL_STATUS_PENDING'],
            ['SUBMITTED' as const, 'TR_SELL_STATUS_PENDING'],
            ['ERROR' as const, 'TR_SELL_STATUS_ERROR'],
            ['BLOCKED' as const, 'TR_SELL_STATUS_ERROR'],
            ['CANCELLED' as const, 'TR_SELL_STATUS_ERROR'],
            ['REFUNDED' as const, 'TR_SELL_STATUS_ERROR'],
            ['SUCCESS' as const, 'TR_SELL_STATUS_SUCCESS'],
            ['LOGIN_REQUEST' as const, 'TR_SELL_STATUS_PENDING'],
            ['SITE_ACTION_REQUEST' as const, 'TR_SELL_STATUS_PENDING'],
        ])('should return %s for %s', (status, expected) => {
            expect(sellUtils.getStatusMessage(status)).toBe(expected);
        });
    });

    describe('isReadyToSendCrypto', () => {
        const trade = mockSellFiatTrade({
            status: 'SEND_CRYPTO',
            destinationAddress: 'destinationAddress',
        });

        it('is ready once the partner sent its payin address', () => {
            expect(sellUtils.isReadyToSendCrypto(trade)).toBe(true);
        });

        it.each([
            ['the partner has not requested the crypto yet', { ...trade, status: 'SUBMITTED' }],
            ['the payin address is missing', { ...trade, destinationAddress: undefined }],
        ] as const)('is not ready when %s', (_, notReadyTrade) => {
            expect(sellUtils.isReadyToSendCrypto(notReadyTrade)).toBe(false);
        });
    });
});
