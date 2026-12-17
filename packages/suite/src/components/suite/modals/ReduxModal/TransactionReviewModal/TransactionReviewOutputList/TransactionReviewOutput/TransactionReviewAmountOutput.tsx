import { Translation, type TranslationKey } from '@suite/intl';
import { type TransactionReviewRowState } from '@suite-common/transaction-review';
import { getCardanoFingerprint } from '@suite-common/wallet-utils';
import { Text } from '@trezor/components';
import { type TokenInfo } from '@trezor/connect';

import { TransactionReviewOutputCard } from './TransactionReviewOutputCard';
import { TransactionReviewAmount } from '../../TransactionReviewCard/TransactionReviewAmount';
import { TransactionReviewLine } from '../../TransactionReviewCard/TransactionReviewLine';
import {
    useTransactionReviewContext,
    useTransactionReviewFlow,
} from '../../TransactionReviewContext/useTransactionReviewContext';

type TransactionReviewAmountOutputProps = {
    value: string;
    token?: TokenInfo;
    state: TransactionReviewRowState;
    /** A flow names the row after what it does with the amount. */
    title?: TranslationKey;
};

/** The amount the transaction sends. */
export const TransactionReviewAmountOutput = ({
    value,
    token,
    state,
    title = 'TR_AMOUNT_SENT',
}: TransactionReviewAmountOutputProps) => {
    const { account } = useTransactionReviewContext();
    const { nativeToken } = useTransactionReviewFlow();

    const cardanoToken = account.networkType === 'cardano' ? token : undefined;
    const cardanoFingerprint =
        cardanoToken && getCardanoFingerprint(account.tokens, cardanoToken.symbol);

    return (
        <TransactionReviewOutputCard title={title} state={state} hasFiat>
            <TransactionReviewLine id="amount" label={<Translation id="AMOUNT" />}>
                <TransactionReviewAmount value={value} token={token ?? nativeToken} />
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
