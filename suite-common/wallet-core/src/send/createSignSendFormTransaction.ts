import { type SignTransactionDep } from '@suite-common/networks';
import { type TrezorDevice } from '@suite-common/suite-types';
import { type Account, type FormState } from '@suite-common/wallet-types';
import { type BlockbookTransaction } from '@trezor/blockchain-link-types';
import { type PROTO } from '@trezor/connect';
import { type Getter } from '@trezor/dependency-injection';
import {
    type PrecomposedTransactionFinal,
    type PrecomposedTransactionFinalCardano,
    type SignTransactionError,
    type SignTransactionResult,
} from '@trezor/network-module-suite-common-types';
import { type Result, err, ok } from '@trezor/type-utils';

import { type SerializedTx, type SignTransactionTimeoutError } from './sendFormTypes';

export type SignSendFormTransactionError =
    SignTransactionError | SignTransactionTimeoutError | undefined;

export type SignSendFormTransactionDeps = {
    networks: SignTransactionDep;
    getSelectedDevice: Getter<[], TrezorDevice | undefined>;
    storeSignedTransaction: (params: {
        serializedTx: SerializedTx;
        signedTx?: BlockbookTransaction;
    }) => void;
    notifySignError: (error: string) => void;
    onSignStart?: () => void;
    onSignError?: (error: SignSendFormTransactionError) => void;
};

export type SignSendFormTransactionParams = {
    formState: FormState;
    precomposedTransaction: PrecomposedTransactionFinal | PrecomposedTransactionFinalCardano;
    selectedAccount: Account;
    paymentRequests?: PROTO.PaymentRequest[];
};

export type SignSendFormTransactionPayload = {
    serializedTx: string;
    signedTx?: BlockbookTransaction;
};

export type SignSendFormTransactionResult = Result<
    SignSendFormTransactionPayload,
    SignSendFormTransactionError
>;

export type SignSendFormTransaction = (
    params: SignSendFormTransactionParams,
) => Promise<SignSendFormTransactionResult>;

export type SignSendFormTransactionDep = {
    signSendFormTransaction: SignSendFormTransaction;
};

export const createSignSendFormTransaction =
    (deps: SignSendFormTransactionDeps): SignSendFormTransaction =>
    async params => {
        const fail = (error: SignSendFormTransactionError): SignSendFormTransactionResult => {
            deps.onSignError?.(error);

            return err(error);
        };

        deps.onSignStart?.();

        const { formState, precomposedTransaction, selectedAccount, paymentRequests } = params;
        const device = deps.getSelectedDevice();

        if (!device || precomposedTransaction?.type !== 'final') {
            return fail({
                error: 'sign-transaction-failed',
                message: 'Invalid input data.',
            });
        }

        let result: SignTransactionResult | undefined;
        try {
            result = await deps.networks.signTransaction(selectedAccount.symbol, {
                formState,
                precomposedTransaction,
                selectedAccount,
                device,
                paymentRequests,
            });
        } catch {
            // Preserve prior inner-thunk rejection handling (toast + undefined error).
        }

        if (!result?.success) {
            // catch manual error from TransactionReviewModal
            const message = result?.error.message ?? 'unknown-error';
            if (message === 'tx-timeout') {
                return fail({
                    error: 'sign-transaction-timeout',
                    message: 'Signing process timed out.',
                });
            }

            if (message === 'tx-cancelled') {
                return fail({
                    error: 'sign-transaction-failed',
                    errorCode: 'Method_Cancel',
                    message: 'User canceled the signing process.',
                });
            }

            deps.notifySignError(message);

            return fail(result?.error);
        }

        const { serializedTx, signedTransaction: signedTx } = result.payload;

        if (serializedTx) {
            // store serializedTx in reducer (TrezorBlockchain.pushTransaction params) to be used in TransactionReviewModal and pushTransaction method
            deps.storeSignedTransaction({
                serializedTx: {
                    tx: serializedTx,
                    symbol: selectedAccount.symbol,
                },
                signedTx,
            });
        }

        return ok({ serializedTx, signedTx });
    };

export const injectSignSendFormTransaction = (services: any): SignSendFormTransactionDep => ({
    signSendFormTransaction: services.signSendFormTransaction,
});
