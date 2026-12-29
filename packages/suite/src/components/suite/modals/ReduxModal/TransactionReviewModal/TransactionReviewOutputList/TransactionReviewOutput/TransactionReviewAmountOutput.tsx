import { Translation } from '@suite/intl';
import { type TransactionReviewRowState } from '@suite-common/transaction-review';
import { getCardanoFingerprint } from '@suite-common/wallet-utils';
import { Text } from '@trezor/components';
import { type TokenInfo } from '@trezor/connect';

import { TransactionReviewOutputCard } from './TransactionReviewOutputCard';
import { isWrappedNativeAction, isYieldAction, yieldStrings } from './outputTranslations';
import { useTransactionReviewFlowCopy } from './useTransactionReviewFlowCopy';
import { TransactionReviewAmount } from '../../TransactionReviewCard/TransactionReviewAmount';
import { TransactionReviewData } from '../../TransactionReviewCard/TransactionReviewData';
import { TransactionReviewLine } from '../../TransactionReviewCard/TransactionReviewLine';
import {
    useTransactionReviewContext,
    useTransactionReviewFlow,
} from '../../TransactionReviewContext/useTransactionReviewContext';

type TransactionReviewAmountOutputProps = {
    value: string;
    /** The name of the chain a vault is on. */
    value2?: string;
    token?: TokenInfo;
    state: TransactionReviewRowState;
};

/** The amount the transaction sends, deposits, withdraws or wraps. */
export const TransactionReviewAmountOutput = ({
    value,
    value2 = '',
    token,
    state,
}: TransactionReviewAmountOutputProps) => {
    const { account } = useTransactionReviewContext();
    const { evmTxType, nativeToken } = useTransactionReviewFlow();
    const copy = useTransactionReviewFlowCopy();

    const amount = <TransactionReviewAmount value={value} token={token ?? nativeToken} />;

    if (isYieldAction(evmTxType)) {
        return (
            <TransactionReviewOutputCard title="AMOUNT" state={state} hasFiat>
                <TransactionReviewLine
                    id="amount"
                    label={<Translation id={yieldStrings[evmTxType].amount} />}
                >
                    {amount}
                </TransactionReviewLine>
                <TransactionReviewLine id="chain" label={<Translation id="TR_CHAIN" />}>
                    <TransactionReviewData value={value2} />
                </TransactionReviewLine>
            </TransactionReviewOutputCard>
        );
    }

    // The card heading already reads "Amount" for a wrap/unwrap, so labelling the line too would
    // print it twice.
    const isWrap = isWrappedNativeAction(evmTxType);
    const cardanoToken = account.networkType === 'cardano' ? token : undefined;
    const cardanoFingerprint =
        cardanoToken && getCardanoFingerprint(account.tokens, cardanoToken.symbol);

    return (
        <TransactionReviewOutputCard
            title={isWrap ? 'AMOUNT' : (copy?.label ?? 'TR_AMOUNT_SENT')}
            state={state}
            hasFiat
        >
            <TransactionReviewLine
                id="amount"
                label={isWrap ? undefined : <Translation id="AMOUNT" />}
            >
                {amount}
            </TransactionReviewLine>
            {!!cardanoFingerprint && (
                <TransactionReviewLine
                    id="cardano-fingerprint"
                    label={<Translation id="TR_CARDANO_FINGERPRINT_HEADLINE" />}
                >
                    <Text>{cardanoFingerprint}</Text>
                </TransactionReviewLine>
            )}
            {!!cardanoToken && cardanoToken.decimals !== 0 && (
                <TransactionReviewLine
                    id="cardano-trezor-amount"
                    label={<Translation id="TR_CARDANO_TREZOR_AMOUNT_HEADLINE" />}
                >
                    <Text>{value}</Text>
                </TransactionReviewLine>
            )}
        </TransactionReviewOutputCard>
    );
};
