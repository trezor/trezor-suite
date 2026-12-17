import { type ComponentType } from 'react';

import {
    type TransactionReviewSource,
    selectTransactionReviewSource,
} from '@suite-common/transaction-review';

import { useSelector } from '#src/hooks/suite/useSelector';

import { TransactionReviewModalLayout } from './TransactionReviewModalLayout';
import { type TransactionReviewModalProps } from './TransactionReviewModalProps';
import { TransactionReviewReplaceByFeeFailed } from './TransactionReviewReplaceByFeeFailed';
import { TransactionReviewConnect } from './TransactionReviewSource/TransactionReviewConnect';
import { TransactionReviewSend } from './TransactionReviewSource/TransactionReviewSend';
import { type TransactionReviewSourceProps } from './TransactionReviewSource/TransactionReviewSourceProps';
import { TransactionReviewStake } from './TransactionReviewSource/TransactionReviewStake';
import { TransactionReviewTronStake } from './TransactionReviewSource/TransactionReviewTronStake';
import { TransactionReviewYield } from './TransactionReviewSource/TransactionReviewYield';

/**
 * Each source brings its own transaction to the review, and its own way to cancel the signing and
 * to sign again. The review itself does not know where the transaction comes from.
 */
const SOURCES: Record<TransactionReviewSource, ComponentType<TransactionReviewSourceProps>> = {
    connect: TransactionReviewConnect,
    tronStake: TransactionReviewTronStake,
    yield: TransactionReviewYield,
    send: TransactionReviewSend,
    stake: TransactionReviewStake,
};

// This modal is opened either in Device (button request) or User (push tx) context
// contexts are distinguished by `type` prop
export const TransactionReviewModal = ({ type, decision }: TransactionReviewModalProps) => {
    const Source = SOURCES[useSelector(selectTransactionReviewSource)];

    return (
        <Source decision={decision}>
            {type === 'review-transaction-rbf-previous-transaction-mined-error' ? (
                <TransactionReviewReplaceByFeeFailed />
            ) : (
                <TransactionReviewModalLayout />
            )}
        </Source>
    );
};
