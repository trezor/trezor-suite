import { createContext } from 'react';

import { type ButtonRequest, type TrezorDevice } from '@suite-common/suite-types';
import { type TransactionReview } from '@suite-common/transaction-review';
import { type SerializedTx } from '@suite-common/wallet-core';
import {
    type Account,
    type FormState,
    type TransactionReviewOutput,
} from '@suite-common/wallet-types';
import { type GeneralPrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { type Deferred } from '@trezor/utils';

/** The state of one review, shared by everything the modal renders. */
export type TransactionReviewContextValue = {
    review: TransactionReview;
    account: Account;
    device: TrezorDevice;
    precomposedTx: GeneralPrecomposedTransactionFinal;
    precomposedForm: FormState;
    serializedTx: SerializedTx | undefined;
    outputs: TransactionReviewOutput[];
    reviewStep: number;
    isFirstStep: boolean;
    lastButtonRequestCode: ButtonRequest['code'] | null;
    deadline: number;
    shouldCheckTxTimeValidity: boolean;
    hasTxReviewExpired: boolean;
    isSending: boolean;
    isRbfConfirmedError: boolean;
    decision: Deferred<boolean, string | number | undefined> | undefined;
    setIsSending: (isSending: boolean) => void;
    onTryAgain: (shouldCancel: boolean) => void;
    onCancel: () => void;
};

export const TransactionReviewContext = createContext<TransactionReviewContextValue | undefined>(
    undefined,
);
