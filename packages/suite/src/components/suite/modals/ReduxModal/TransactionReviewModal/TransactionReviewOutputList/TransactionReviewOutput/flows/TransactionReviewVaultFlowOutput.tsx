import { Translation } from '@suite/intl';

import { TransactionReviewAmount } from '../../../TransactionReviewCard/TransactionReviewAmount';
import { TransactionReviewData } from '../../../TransactionReviewCard/TransactionReviewData';
import { TransactionReviewLine } from '../../../TransactionReviewCard/TransactionReviewLine';
import { useTransactionReviewFlow } from '../../../TransactionReviewContext/useTransactionReviewContext';
import { TransactionReviewDefaultOutput } from '../TransactionReviewDefaultOutput';
import { TransactionReviewOutputCard } from '../TransactionReviewOutputCard';
import { type TransactionReviewOutputProps } from '../TransactionReviewOutputProps';
import { TransactionReviewRecipientOutput } from '../TransactionReviewRecipientOutput';
import { TransactionReviewTextOutput } from '../TransactionReviewTextOutput';

const COPY = {
    deposit: {
        title: 'TR_EARN_YIELD_REVIEW_DEPOSIT_TITLE',
        description: 'TR_EARN_YIELD_REVIEW_DEPOSIT_DESCRIPTION',
        vaultTitle: 'TR_EARN_YIELD_DEPOSIT_TO',
        amountLabel: 'TR_EARN_YIELD_REVIEW_DEPOSIT_AMOUNT',
    },
    withdraw: {
        title: 'TR_EARN_YIELD_REVIEW_WITHDRAW_TITLE',
        description: 'TR_EARN_YIELD_REVIEW_WITHDRAW_DESCRIPTION',
        vaultTitle: 'TR_EARN_YIELD_WITHDRAW_FROM',
        amountLabel: 'TR_EARN_YIELD_REVIEW_WITHDRAW_AMOUNT',
    },
    redeem: {
        title: 'TR_EARN_YIELD_REVIEW_REDEEM_TITLE',
        description: 'TR_EARN_YIELD_REVIEW_REDEEM_DESCRIPTION',
        vaultTitle: 'TR_EARN_YIELD_REDEEM_FROM',
        amountLabel: 'TR_EARN_YIELD_REVIEW_REDEEM_AMOUNT',
    },
} as const;

const isVaultAction = (evmTxType: string | undefined): evmTxType is keyof typeof COPY =>
    evmTxType !== undefined && evmTxType in COPY;

/** A deposit to a yield vault, or a withdrawal or redemption from one. */
export const TransactionReviewVaultFlowOutput = ({
    output,
    state,
}: TransactionReviewOutputProps) => {
    const { evmTxType, nativeToken } = useTransactionReviewFlow();

    if (!isVaultAction(evmTxType)) {
        return <TransactionReviewDefaultOutput output={output} state={state} />;
    }
    const copy = COPY[evmTxType];

    switch (output.type) {
        case 'data':
            return (
                <TransactionReviewTextOutput id="data" title={copy.title} state={state}>
                    <Translation id={copy.description} />
                </TransactionReviewTextOutput>
            );
        // The row builder puts the name of the vault in place of its address.
        case 'address':
            return (
                <TransactionReviewTextOutput id="address" title={copy.vaultTitle} state={state}>
                    {output.value}
                </TransactionReviewTextOutput>
            );
        case 'regular_legacy':
            return (
                <TransactionReviewRecipientOutput
                    type="regular_legacy"
                    title={copy.vaultTitle}
                    value={output.value}
                    state={state}
                />
            );
        case 'amount':
            return (
                <TransactionReviewOutputCard title="AMOUNT" state={state} hasFiat>
                    <TransactionReviewLine
                        id="amount"
                        label={<Translation id={copy.amountLabel} />}
                    >
                        <TransactionReviewAmount
                            value={output.value}
                            token={output.token ?? nativeToken}
                        />
                    </TransactionReviewLine>
                    <TransactionReviewLine id="chain" label={<Translation id="TR_CHAIN" />}>
                        <TransactionReviewData value={output.value2 ?? ''} />
                    </TransactionReviewLine>
                </TransactionReviewOutputCard>
            );
        default:
            return <TransactionReviewDefaultOutput output={output} state={state} />;
    }
};
