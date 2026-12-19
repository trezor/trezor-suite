import { type ReactNode, useMemo } from 'react';

import { getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import { Translation } from '@suite-native/intl';
import type { PrecomposedTransactionError } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { isArrayMember } from '@trezor/utils';

export type UsePrecomposedTransactionErrorProps = {
    error: string | null | undefined;
    networkSymbol?: NetworkSymbol;
};

const VALID_PRECOMPOSED_ERRORS: PrecomposedTransactionError['error'][] = [
    'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
    'AMOUNT_IS_NOT_ENOUGH',
    'AMOUNT_IS_TOO_LOW',
    'AMOUNT_IS_LESS_THAN_RESERVE',
    'TR_STAKE_NOT_ENOUGH_FUNDS',
    'REMAINING_BALANCE_LESS_THAN_RENT',
    'AMOUNT_NOT_ENOUGH_CURRENCY_FEE_WITH_ETH_AMOUNT',
    'TR_STAKE_TX_PREPARATION_FAILED',
    'TR_STAKE_SOL_STAKED_BALANCE_CHANGED',
    'TR_STAKE_SOL_FEE_ESTIMATE_INVALID',
    'TR_STAKE_SOL_NOTHING_TO_CLAIM',
    'NOT-ENOUGH-FUNDS',
    'AMOUNT_IS_NOT_IN_RANGE_DECIMALS',
    'CUSTOM_PRIORITY_HIGHER_THAN_MAX',
    'CUSTOM_FEE_LIMIT_BELOW_RECOMMENDED',
];

/**
 * Type guard to check if an error is a precomposed transaction error
 */
export const isPrecomposedTransactionError = (
    error: string,
): error is PrecomposedTransactionError['error'] => isArrayMember(error, VALID_PRECOMPOSED_ERRORS);

/**
 * Hook to get precomposed transaction error translation with proper values
 */
export const usePrecomposedTransactionError = ({
    error,
    networkSymbol,
}: UsePrecomposedTransactionErrorProps): ReactNode | null =>
    useMemo(() => {
        if (!error || !isPrecomposedTransactionError(error)) {
            return null;
        }

        const networkDisplaySymbol = networkSymbol ? getNetworkDisplaySymbol(networkSymbol) : '';

        switch (error) {
            case 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE':
            case 'NOT-ENOUGH-FUNDS':
                return (
                    <Translation
                        id="transactionManagement.precomposedTransaction.errors.amountNotEnoughCurrencyFee"
                        values={{ networkDisplaySymbol }}
                    />
                );

            case 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE_WITH_ETH_AMOUNT':
                return (
                    <Translation
                        id="transactionManagement.precomposedTransaction.errors.amountNotEnoughCurrencyFeeWithEthAmount"
                        values={{ networkDisplaySymbol }}
                    />
                );

            case 'AMOUNT_IS_LESS_THAN_RESERVE':
                return (
                    <Translation id="transactionManagement.precomposedTransaction.errors.amountIsLessThanReserve" />
                );

            case 'REMAINING_BALANCE_LESS_THAN_RENT':
                return (
                    <Translation id="transactionManagement.precomposedTransaction.errors.remainingBalanceLessThanRent" />
                );

            case 'AMOUNT_IS_NOT_ENOUGH':
                return (
                    <Translation id="transactionManagement.precomposedTransaction.errors.amountIsNotEnough" />
                );

            case 'AMOUNT_IS_TOO_LOW':
                return (
                    <Translation id="transactionManagement.precomposedTransaction.errors.amountIsTooLow" />
                );

            case 'TR_STAKE_NOT_ENOUGH_FUNDS':
                return (
                    <Translation id="transactionManagement.precomposedTransaction.errors.stakeNotEnoughFunds" />
                );

            case 'TR_STAKE_TX_PREPARATION_FAILED':
                return (
                    <Translation id="transactionManagement.precomposedTransaction.errors.stakeTxPreparationFailed" />
                );

            case 'TR_STAKE_SOL_STAKED_BALANCE_CHANGED':
                return (
                    <Translation id="transactionManagement.precomposedTransaction.errors.stakedBalanceChanged" />
                );

            case 'TR_STAKE_SOL_FEE_ESTIMATE_INVALID':
                return (
                    <Translation id="transactionManagement.precomposedTransaction.errors.solanaStakingFeeEstimateInvalid" />
                );

            case 'TR_STAKE_SOL_NOTHING_TO_CLAIM':
                return (
                    <Translation id="transactionManagement.precomposedTransaction.errors.solanaStakingNothingToClaim" />
                );

            case 'AMOUNT_IS_NOT_IN_RANGE_DECIMALS':
                return (
                    <Translation id="transactionManagement.fees.custom.bottomSheet.errors.decimals" />
                );

            case 'CUSTOM_PRIORITY_HIGHER_THAN_MAX':
                return (
                    <Translation id="transactionManagement.fees.custom.bottomSheet.errors.maxPriorityFee.higherThanMaxFee" />
                );

            case 'CUSTOM_FEE_LIMIT_BELOW_RECOMMENDED':
                return (
                    <Translation id="transactionManagement.precomposedTransaction.errors.customFeeLimitBelowRecommended" />
                );

            default:
                return (
                    <Translation id="transactionManagement.precomposedTransaction.errors.amountIsNotEnough" />
                );
        }
    }, [error, networkSymbol]);
