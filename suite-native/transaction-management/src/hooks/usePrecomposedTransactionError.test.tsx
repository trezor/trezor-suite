import { Text } from 'react-native';

import { getTranslation } from '@suite-native/intl';
import { renderHookWithBasicProvider, renderWithBasicProvider } from '@suite-native/test-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type UsePrecomposedTransactionErrorProps,
    usePrecomposedTransactionError,
} from './usePrecomposedTransactionError';

const btcSymbol = asNetworkSymbol('btc');
const ethSymbol = asNetworkSymbol('eth');

const ErrorText = (props: UsePrecomposedTransactionErrorProps) => {
    const msg = usePrecomposedTransactionError(props);

    return <Text>{msg}</Text>;
};

describe('usePrecomposedTransactionError', () => {
    const networkSymbol = btcSymbol;
    const networkDisplaySymbol = 'BTC';

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it.each([[null], [undefined], ['INVALID_ERROR'], ['']])(
        'should return null when error is %s',
        async error => {
            const { result } = await renderHookWithBasicProvider(() =>
                usePrecomposedTransactionError({ error, networkSymbol }),
            );

            expect(result.current).toBeNull();
        },
    );

    it.each([
        {
            error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
            expectedErrorMsg: getTranslation(
                'transactionManagement.precomposedTransaction.errors.amountNotEnoughCurrencyFee',
                { networkDisplaySymbol },
            ),
        },
        {
            error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE_WITH_ETH_AMOUNT',
            expectedErrorMsg: getTranslation(
                'transactionManagement.precomposedTransaction.errors.amountNotEnoughCurrencyFee',
                { networkDisplaySymbol },
            ),
        },
        {
            error: 'NOT-ENOUGH-FUNDS',
            expectedErrorMsg: getTranslation(
                'transactionManagement.precomposedTransaction.errors.amountNotEnoughCurrencyFee',
                { networkDisplaySymbol },
            ),
        },
        {
            error: 'AMOUNT_IS_LESS_THAN_RESERVE',
            expectedErrorMsg: getTranslation(
                'transactionManagement.precomposedTransaction.errors.amountIsLessThanReserve',
            ),
        },
        {
            error: 'REMAINING_BALANCE_LESS_THAN_RENT',
            expectedErrorMsg: getTranslation(
                'transactionManagement.precomposedTransaction.errors.remainingBalanceLessThanRent',
            ),
        },
        {
            error: 'AMOUNT_IS_NOT_ENOUGH',
            expectedErrorMsg: getTranslation(
                'transactionManagement.precomposedTransaction.errors.amountIsNotEnough',
            ),
        },
        {
            error: 'AMOUNT_IS_TOO_LOW',
            expectedErrorMsg: getTranslation(
                'transactionManagement.precomposedTransaction.errors.amountIsTooLow',
            ),
        },
        {
            error: 'TR_STAKE_NOT_ENOUGH_FUNDS',
            expectedErrorMsg: getTranslation(
                'transactionManagement.precomposedTransaction.errors.stakeNotEnoughFunds',
            ),
        },
        {
            error: 'TR_STAKE_SOL_FEE_ESTIMATE_INVALID',
            expectedErrorMsg: getTranslation(
                'transactionManagement.precomposedTransaction.errors.solanaStakingFeeEstimateInvalid',
            ),
        },
        {
            error: 'TR_STAKE_SOL_NOTHING_TO_CLAIM',
            expectedErrorMsg: getTranslation(
                'transactionManagement.precomposedTransaction.errors.solanaStakingNothingToClaim',
            ),
        },
        {
            error: 'AMOUNT_IS_NOT_IN_RANGE_DECIMALS',
            expectedErrorMsg: getTranslation(
                'transactionManagement.fees.custom.bottomSheet.errors.decimals',
            ),
        },
        {
            error: 'CUSTOM_PRIORITY_HIGHER_THAN_MAX',
            expectedErrorMsg: getTranslation(
                'transactionManagement.fees.custom.bottomSheet.errors.maxPriorityFee.higherThanMaxFee',
            ),
        },
        {
            error: 'CUSTOM_FEE_LIMIT_BELOW_RECOMMENDED',
            expectedErrorMsg: getTranslation(
                'transactionManagement.precomposedTransaction.errors.customFeeLimitBelowRecommended',
            ),
        },
    ])('should return correct translation data for $error', async ({ error, expectedErrorMsg }) => {
        const { getByText } = await renderWithBasicProvider(
            <ErrorText error={error} networkSymbol={networkSymbol} />,
        );

        expect(getByText(expectedErrorMsg)).toBeOnTheScreen();
    });

    it('should handle context without network symbol', async () => {
        const { getByText } = await renderWithBasicProvider(
            <ErrorText error="AMOUNT_NOT_ENOUGH_CURRENCY_FEE" />,
        );

        expect(
            getByText(
                getTranslation(
                    'transactionManagement.precomposedTransaction.errors.amountNotEnoughCurrencyFee',
                    { networkDisplaySymbol: '' },
                ),
            ),
        ).toBeOnTheScreen();
    });

    it('should handle different network symbols', async () => {
        const { getByText } = await renderWithBasicProvider(
            <ErrorText error="AMOUNT_NOT_ENOUGH_CURRENCY_FEE" networkSymbol={ethSymbol} />,
        );

        expect(
            getByText(
                getTranslation(
                    'transactionManagement.precomposedTransaction.errors.amountNotEnoughCurrencyFee',
                    { networkDisplaySymbol: 'ETH' },
                ),
            ),
        ).toBeOnTheScreen();
    });
});
