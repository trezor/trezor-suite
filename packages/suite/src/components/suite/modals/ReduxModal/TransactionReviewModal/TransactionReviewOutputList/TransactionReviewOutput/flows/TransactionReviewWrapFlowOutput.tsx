import { useTranslation } from '@suite/intl';
import { getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import { getWrappedNativeSymbol } from '@trezor/network-ethereum-suite-common';

import { TransactionReviewAmount } from '../../../TransactionReviewCard/TransactionReviewAmount';
import { TransactionReviewLine } from '../../../TransactionReviewCard/TransactionReviewLine';
import {
    useTransactionReviewContext,
    useTransactionReviewFlow,
} from '../../../TransactionReviewContext/useTransactionReviewContext';
import { TransactionReviewDataOutput } from '../TransactionReviewDataOutput';
import { TransactionReviewDefaultOutput } from '../TransactionReviewDefaultOutput';
import { TransactionReviewOutputCard } from '../TransactionReviewOutputCard';
import { type TransactionReviewOutputProps } from '../TransactionReviewOutputProps';

/** Wrapping the native currency into its token, or unwrapping it. */
export const TransactionReviewWrapFlowOutput = ({
    output,
    state,
}: TransactionReviewOutputProps) => {
    const { symbol } = useTransactionReviewContext().account;
    const { evmTxType, nativeToken } = useTransactionReviewFlow();
    const { translationString } = useTranslation();

    switch (output.type) {
        // Mirrors the firmware's clear-signing "Intent" screen, which reads "Wrap ETH to WETH" /
        // "Unwrap WETH to ETH" for a canonical WETH deposit()/withdraw().
        case 'contract_intent':
            return (
                <TransactionReviewDataOutput
                    id="contract_intent"
                    title="TR_TRADING_INTENT"
                    value={translationString(
                        evmTxType === 'unwrap'
                            ? 'TR_EARN_YIELD_UNWRAP_TITLE'
                            : 'TR_EARN_YIELD_WRAP_TITLE',
                        {
                            nativeSymbol: getNetworkDisplaySymbol(symbol),
                            tokenSymbol: getWrappedNativeSymbol(symbol),
                        },
                    )}
                    state={state}
                />
            );
        // The card heading already reads "Amount", so the line carries no label of its own.
        case 'amount':
            return (
                <TransactionReviewOutputCard title="AMOUNT" state={state} hasFiat>
                    <TransactionReviewLine id="amount">
                        <TransactionReviewAmount
                            value={output.value}
                            token={output.token ?? nativeToken}
                        />
                    </TransactionReviewLine>
                </TransactionReviewOutputCard>
            );
        default:
            return <TransactionReviewDefaultOutput output={output} state={state} />;
    }
};
