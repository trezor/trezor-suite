import { Translation, type TranslationKey } from '@suite/intl';
import {
    type TransactionReviewRowState,
    type TransactionReviewTotal,
    type TransactionReviewTotalLine,
} from '@suite-common/transaction-review';
import { isTestnet } from '@suite-common/wallet-utils';
import { Text } from '@trezor/components';

import { TransactionReviewAmount } from '../TransactionReviewCard/TransactionReviewAmount';
import { TransactionReviewCard } from '../TransactionReviewCard/TransactionReviewCard';
import { TransactionReviewLine } from '../TransactionReviewCard/TransactionReviewLine';
import { useTransactionReviewContext } from '../TransactionReviewContext/useTransactionReviewContext';

const TITLES: Record<TransactionReviewTotal['title'], TranslationKey> = {
    networkFee: 'TR_NETWORK_FEE',
    summary: 'TR_SUMMARY',
    totalIncludingFee: 'TR_TOTAL_INCLUDING_FEE',
};

const AMOUNT_LABELS: Record<
    Exclude<TransactionReviewTotalLine['kind'], 'tronResource'>,
    TranslationKey
> = {
    amount: 'AMOUNT',
    totalAmount: 'TR_TOTAL_AMOUNT',
    total: 'TR_TOTAL',
    fee: 'TR_TX_FEE',
    maxFee: 'MAX_FEE',
    includingFee: 'TR_INCLUDING_FEE',
    feeIncludingRent: 'TR_TX_FEE_INCLUDING_RENT',
};

export type TransactionReviewTotalOutputProps = {
    total: TransactionReviewTotal;
    state: TransactionReviewRowState;
};

/** The last card of the review: what the device sums up before it signs. */
export const TransactionReviewTotalOutput = ({
    total,
    state,
}: TransactionReviewTotalOutputProps) => {
    const { symbol, accountType } = useTransactionReviewContext().account;

    return (
        <TransactionReviewCard
            title={<Translation id={TITLES[total.title]} />}
            state={state}
            networkSymbol={symbol}
            isFiatVisible={!isTestnet(symbol) && accountType !== 'placeholder'}
        >
            {total.lines.map(line =>
                line.kind === 'tronResource' ? (
                    <TransactionReviewLine
                        id={line.id}
                        key={line.id}
                        label={<Translation id="TR_TRON_RESOURCE" />}
                    >
                        <Text>
                            <Translation
                                id={
                                    line.resource === 'energy'
                                        ? 'TR_TRON_ENERGY'
                                        : 'TR_TRON_BANDWIDTH'
                                }
                            />
                        </Text>
                    </TransactionReviewLine>
                ) : (
                    <TransactionReviewLine
                        id={line.id}
                        key={line.id}
                        label={<Translation id={AMOUNT_LABELS[line.kind]} />}
                    >
                        <TransactionReviewAmount value={line.value} token={line.token} />
                    </TransactionReviewLine>
                ),
            )}
        </TransactionReviewCard>
    );
};
