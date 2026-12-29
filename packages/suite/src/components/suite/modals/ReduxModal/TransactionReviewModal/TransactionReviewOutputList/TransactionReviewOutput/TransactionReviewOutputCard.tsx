import { type ReactNode } from 'react';

import { Translation, type TranslationKey } from '@suite/intl';
import { type TransactionReviewRowState } from '@suite-common/transaction-review';
import { isTestnet } from '@suite-common/wallet-utils';

import { TransactionReviewCard } from '../../TransactionReviewCard/TransactionReviewCard';
import {
    useTransactionReviewContext,
    useTransactionReviewFlow,
} from '../../TransactionReviewContext/useTransactionReviewContext';

export type TransactionReviewOutputCardProps = {
    title: TranslationKey;
    state: TransactionReviewRowState;
    /** The card lists what the transaction spends, which is also shown in the fiat currency. */
    hasFiat?: boolean;
    children: ReactNode;
};

/** The card of a review row, in the network of the account that signs. */
export const TransactionReviewOutputCard = ({
    title,
    state,
    hasFiat = false,
    children,
}: TransactionReviewOutputCardProps) => {
    const { symbol } = useTransactionReviewContext().account;
    const { nativeToken } = useTransactionReviewFlow();

    return (
        <TransactionReviewCard
            title={<Translation id={title} />}
            state={state}
            networkSymbol={symbol}
            isFiatVisible={hasFiat && !isTestnet(symbol) && !nativeToken}
        >
            {children}
        </TransactionReviewCard>
    );
};
