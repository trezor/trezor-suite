import { type TrezorDevice } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import {
    type TransactionReviewAfterSigning,
    getTransactionReviewSubject,
} from '@suite-common/transaction-review';
import {
    type Account,
    type TransactionReviewForm,
    type TransactionReviewOutput,
} from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type TransactionReviewContextValue } from '../src/components/suite/modals/ReduxModal/TransactionReviewModal/TransactionReviewContext/TransactionReviewContext';

type MockTransactionReviewContextParams = Partial<
    Omit<TransactionReviewContextValue, 'subject'>
> & {
    account?: Account;
    device?: TrezorDevice;
    precomposedTx?: Partial<PrecomposedTransactionFinal>;
    precomposedForm?: TransactionReviewForm;
    afterSigning?: TransactionReviewAfterSigning;
    rows?: TransactionReviewOutput[];
};

/** By default an unsigned ethereum payment on the first step of its review. */
export const mockTransactionReviewContext = ({
    account = mockWalletAccount({ symbol: asNetworkSymbol('eth'), accountType: 'normal' }),
    device = mockSuiteDevice(),
    precomposedTx,
    precomposedForm = {},
    afterSigning = 'broadcast',
    rows = [],
    ...context
}: MockTransactionReviewContextParams = {}): TransactionReviewContextValue => ({
    subject: getTransactionReviewSubject({
        account,
        device,
        precomposedTx: {
            type: 'final',
            fee: '1000',
            feePerByte: '1',
            totalSpent: '101000',
            bytes: 0,
            inputs: [],
            outputs: [{ address: 'address', amount: '100000' }],
            outputsPermutation: [0],
            ...precomposedTx,
        },
        precomposedForm,
        ethereumNonce: undefined,
        afterSigning,
        rows,
    }),
    device,
    serializedTx: undefined,
    reviewStep: 0,
    isFirstStep: true,
    lastButtonRequestCode: null,
    deadline: 0,
    shouldCheckTxTimeValidity: false,
    isSending: false,
    decision: undefined,
    setIsSending: () => undefined,
    onTryAgain: () => undefined,
    onCancel: () => undefined,
    ...context,
});
