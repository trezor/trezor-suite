import { createContext } from 'react';

import { type TransactionCreatedEventAction } from '@suite/analytics';
import { type ButtonRequest, type TrezorDevice } from '@suite-common/suite-types';
import { type TransactionReviewSubject } from '@suite-common/transaction-review';
import { type SerializedTx } from '@suite-common/wallet-core';
import { type Deferred } from '@trezor/utils';

/** The state of one review, shared by everything the modal renders. */
export type TransactionReviewContextValue = {
    /** What is being signed. */
    subject: TransactionReviewSubject;
    device: TrezorDevice;
    serializedTx: SerializedTx | undefined;
    reviewStep: number;
    isFirstStep: boolean;
    lastButtonRequestCode: ButtonRequest['code'] | null;
    deadline: number;
    shouldCheckTxTimeValidity: boolean;
    isSending: boolean;
    decision: Deferred<boolean, string | number | undefined> | undefined;
    setIsSending: (isSending: boolean) => void;
    /** Present when the source reports its transactions to analytics. */
    reportCreated?: (action: TransactionCreatedEventAction) => void;
    onTryAgain: (shouldCancel: boolean) => void;
    onCancel: () => void;
};

export const TransactionReviewContext = createContext<TransactionReviewContextValue | undefined>(
    undefined,
);
