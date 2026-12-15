import { type ButtonRequest } from '@suite-common/suite-types';
import { type SerializedTx } from '@suite-common/wallet-core';
import {
    type Account,
    type FormState,
    type TransactionReviewOutput,
} from '@suite-common/wallet-types';
import { isDeviceReviewOnlyTransaction, isRbfTransaction } from '@suite-common/wallet-utils';
import { type GeneralPrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';

import { ReplaceByFeeFailedOriginalTxConfirmed } from '../../UserContextModal/TxDetailModal/ReplaceByFeeFailedOriginalTxConfirmed';
import { TransactionReviewDetails } from '../TransactionReviewDetails';
import { TransactionReviewOutputList } from './TransactionReviewOutputList';
import { TransactionReviewFollowDevice } from '../TransactionReviewFollowDevice';

type TransactionReviewModalContentProps = {
    account: Account;
    precomposedTx: GeneralPrecomposedTransactionFinal;
    precomposedForm: FormState;
    outputs: TransactionReviewOutput[];
    isSending: boolean;
    onTryAgain: (cancel: boolean) => void;
    reviewStep: number;
    isFirstStep: boolean;
    lastButtonRequestCode: ButtonRequest['code'] | null;
    serializedTx?: SerializedTx;
    areDetailsVisible: boolean;
    deadline: number;
    isRbfConfirmedError?: boolean;
};

/** What the review shows in place of its rows, when it has something else to say. */
export const TransactionReviewModalContent = ({
    account,
    precomposedTx,
    areDetailsVisible,
    serializedTx,
    reviewStep,
    isFirstStep,
    lastButtonRequestCode,
    precomposedForm,
    outputs,
    onTryAgain,
    isSending,
    deadline,
    isRbfConfirmedError,
}: TransactionReviewModalContentProps) => {
    if (areDetailsVisible) {
        return <TransactionReviewDetails tx={precomposedTx} txHash={serializedTx?.tx} />;
    }

    if (isDeviceReviewOnlyTransaction(precomposedTx)) {
        return <TransactionReviewFollowDevice isSigned={!!serializedTx} />;
    }

    if (isRbfConfirmedError && isRbfTransaction(precomposedTx)) {
        return (
            <ReplaceByFeeFailedOriginalTxConfirmed
                type={precomposedTx.rbfType}
                networkType={account.networkType}
            />
        );
    }

    return (
        <TransactionReviewOutputList
            account={account}
            precomposedTx={precomposedTx}
            precomposedForm={precomposedForm}
            signedTx={serializedTx}
            outputs={outputs}
            reviewStep={reviewStep}
            isFirstStep={isFirstStep}
            lastButtonRequestCode={lastButtonRequestCode}
            isSending={isSending}
            deadline={deadline}
            onTryAgain={onTryAgain}
        />
    );
};
