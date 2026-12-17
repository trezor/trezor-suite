import { useSelector } from 'react-redux';

import { selectAccountIncludingChosenInTrading } from '@suite/account';
import {
    type TransactionCreatedEventAction,
    events,
    injectDesktopAnalytics,
} from '@suite/analytics';
import { getTransactionCreatedEventPayload } from '@suite-common/analytics';
import {
    type TransactionReviewSource,
    selectTransactionReviewTxType,
    useTransactionReviewSubject,
} from '@suite-common/transaction-review';
import { type YieldRootState } from '@suite-common/wallet-core';
import { type FormState } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { type GeneralPrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';

import {
    TransactionReviewModalBody,
    type TransactionReviewModalBodyProps,
} from '../TransactionReviewModalBody';

type TransactionReviewComposedProps = Omit<
    TransactionReviewModalBodyProps,
    'subject' | 'reportCreated'
> & {
    source: Exclude<TransactionReviewSource, 'connect'>;
    precomposedTx: GeneralPrecomposedTransactionFinal | undefined;
    precomposedForm: FormState | undefined;
    ethereumNonce: string | undefined;
};

/** The review of a transaction one of Suite's own forms composed. */
export const TransactionReviewComposed = ({
    source,
    precomposedTx,
    precomposedForm,
    ethereumNonce,
    ...body
}: TransactionReviewComposedProps) => {
    const { analytics } = useServices(injectDesktopAnalytics);
    const account = useSelector(selectAccountIncludingChosenInTrading);
    const txType = useSelector((state: YieldRootState) =>
        precomposedForm ? selectTransactionReviewTxType(state, source, precomposedForm) : undefined,
    );
    const subject = useTransactionReviewSubject({
        account,
        precomposedTx,
        precomposedForm,
        ethereumNonce,
        afterSigning: precomposedForm?.options.includes('broadcast') ? 'broadcast' : 'export',
    });

    const reportCreated = (action: TransactionCreatedEventAction) => {
        if (!subject || !precomposedForm) return;

        analytics.report({
            type: events.transactionCreatedEvent.name,
            payload: getTransactionCreatedEventPayload({
                action,
                account: subject.account,
                precomposedForm,
                tokens:
                    txType === 'yield'
                        ? (subject.token?.symbol ?? '')
                        : subject.rows
                              .filter(output => output.token?.symbol)
                              .map(output => output.token?.symbol)
                              .join(','),
                txType,
            }),
        });
    };

    return <TransactionReviewModalBody {...body} subject={subject} reportCreated={reportCreated} />;
};
