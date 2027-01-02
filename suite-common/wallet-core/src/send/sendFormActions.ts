import { createAction } from '@reduxjs/toolkit';

import { type TokenAddress } from '@suite-common/tokens';
import { type AccountKey, type FormState } from '@suite-common/wallet-types';
import { type BlockbookTransaction } from '@trezor/blockchain-link-types';
import { type GeneralPrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';

import { SEND_MODULE_PREFIX } from './sendFormConstants';
import { type SerializedTx } from './sendFormTypes';

const storeDraft = createAction(
    `${SEND_MODULE_PREFIX}/store-draft`,
    (payload: { accountKey: AccountKey; formState: FormState; tokenContract?: TokenAddress }) => ({
        payload,
    }),
);

const removeDraft = createAction(
    `${SEND_MODULE_PREFIX}/remove-draft`,
    (payload: { accountKey: AccountKey; tokenContract?: TokenAddress }) => ({
        payload,
    }),
);

const storePrecomposedTransaction = createAction(
    `${SEND_MODULE_PREFIX}/store-precomposed-transaction`,
    (payload: {
        formState: FormState;
        precomposedTransaction: GeneralPrecomposedTransactionFinal;
        accountKey?: AccountKey;
        attemptId?: string;
    }) => ({
        payload,
    }),
);

const startAttempt = createAction(`${SEND_MODULE_PREFIX}/start-attempt`, (payload: string) => ({
    payload,
}));

const requestRetry = createAction<{ attemptId: string; retryId: string }>(
    `${SEND_MODULE_PREFIX}/request-retry`,
);

const setIsSigning = createAction(`${SEND_MODULE_PREFIX}/set-is-signing`, (payload: boolean) => ({
    payload,
}));

const storeSignedTransaction = createAction(
    `${SEND_MODULE_PREFIX}/store-signed-transaction`,
    (payload: {
        serializedTx: SerializedTx;
        signedTx?: BlockbookTransaction;
        attemptId?: string;
    }) => ({
        payload,
    }),
);

// The EVM nonce resolved at signing time (backend-checked, next-available). Stored so the
// transaction review modal can display the exact nonce being signed without resolving it again.
const storeResolvedEthereumNonce = createAction(
    `${SEND_MODULE_PREFIX}/store-resolved-ethereum-nonce`,
    (payload: string) => ({
        payload,
    }),
);

const discardTransaction = createAction(`${SEND_MODULE_PREFIX}/discard-transaction`);

const clearSignedTransactionData = createAction(`${SEND_MODULE_PREFIX}/clear-signed-transaction`);

const sendRaw = createAction(`${SEND_MODULE_PREFIX}/sendRaw`, (payload: boolean) => ({
    payload,
}));

export const dispose = createAction(`${SEND_MODULE_PREFIX}/dispose`);

export const sendFormActions = {
    storeDraft,
    removeDraft,
    storePrecomposedTransaction,
    startAttempt,
    requestRetry,
    setIsSigning,
    storeSignedTransaction,
    storeResolvedEthereumNonce,
    discardTransaction,
    clearSignedTransactionData,
    sendRaw,
    dispose,
};
