import { type AccountKey, type FormState, type SendFormDraftKey } from '@suite-common/wallet-types';
import { getSendFormDraftKey } from '@suite-common/wallet-utils';
import { type BlockbookTransaction } from '@trezor/blockchain-link-types';
import { type GeneralPrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import {
    type ActionTypesDep,
    type ReducersDep,
    createReducerWithExtraDeps,
} from '@trezor/redux-utils';
import { cloneObject } from '@trezor/utils';

import { sendFormActions } from './sendFormActions';
import { type SerializedTx } from './sendFormTypes';
import { accountsActions } from '../accounts/accountsActions';

export type SendFormDrafts = {
    // Note: suite-native store drafts per tokens, desktop and web store drafts per accountKey only
    [key: SendFormDraftKey]: FormState;
};

export type SendState = {
    drafts: SendFormDrafts;
    sendRaw?: boolean;
    precomposedTx?: GeneralPrecomposedTransactionFinal;
    precomposedForm?: FormState; // Used to pass the form state to the review modal. Holds similar data as drafts, but drafts are not used in RBF form.
    attemptId?: string; // Set only by desktop and web. The payment that the review belongs to, until the review is cleared.
    isRetryPending?: boolean;
    isSigning?: boolean; // Set only by desktop and web, while a transaction is being prepared and signed.
    signedTx?: BlockbookTransaction;
    serializedTx?: SerializedTx; // Hexadecimal representation of signed transaction (payload for TrezorBlockchain.pushTransaction).
    accountKey?: AccountKey; // Account key for the transaction being processed.
    resolvedEthereumNonce?: string; // EVM nonce resolved at signing time, shown in the review modal.
};

export const initialState: SendState = {
    drafts: {},
    precomposedTx: undefined,
    serializedTx: undefined,
    signedTx: undefined,
    accountKey: undefined,
};

export type SendRootState = {
    wallet: {
        send: SendState;
    };
};

export type SendFormReducerDeps = ActionTypesDep<'storageLoad'> &
    ReducersDep<'storageLoadFormDrafts'>;

// A payment that was given up must not write into the review of a newer one.
const isGivenUp = (state: SendState, attemptId?: string) =>
    attemptId !== undefined && attemptId !== state.attemptId;

export const prepareSendFormReducer = createReducerWithExtraDeps(
    initialState,
    (builder, extra: SendFormReducerDeps) => {
        builder
            .addCase(
                sendFormActions.storeDraft,
                (state, { payload: { accountKey, tokenContract, formState } }) => {
                    const draftKey = getSendFormDraftKey(accountKey, tokenContract);

                    // Deep-cloning to prevent buggy interaction between react-hook-form and immer, see https://github.com/orgs/react-hook-form/discussions/3715#discussioncomment-2151458
                    // Otherwise, whenever the outputs fieldArray is updated after the form draft or precomposedForm is saved, there is na error:
                    // TypeError: Cannot assign to read only property of object '#<Object>'
                    // This might not be necessary in the future when the dependencies are upgraded.
                    state.drafts[draftKey] = cloneObject(formState);
                },
            )
            .addCase(
                sendFormActions.removeDraft,
                (state, { payload: { accountKey, tokenContract } }) => {
                    const draftKey = getSendFormDraftKey(accountKey, tokenContract);

                    delete state.drafts[draftKey];
                },
            )
            .addCase(
                sendFormActions.storePrecomposedTransaction,
                (
                    state,
                    { payload: { precomposedTransaction, formState, accountKey, attemptId } },
                ) => {
                    if (isGivenUp(state, attemptId)) return;

                    delete state.isRetryPending;
                    state.precomposedTx = precomposedTransaction;
                    // Deep-cloning to prevent buggy interaction between react-hook-form and immer, see https://github.com/orgs/react-hook-form/discussions/3715#discussioncomment-2151458
                    // Otherwise, whenever the outputs fieldArray is updated after the form draft or precomposedForm is saved, there is na error:
                    // TypeError: Cannot assign to read only property of object '#<Object>'
                    // This might not be necessary in the future when the dependencies are upgraded.
                    state.precomposedForm = cloneObject(formState);
                    state.accountKey = accountKey;
                },
            )
            .addCase(sendFormActions.requestRetry, (state, { payload }) => {
                if (state.isRetryPending || state.attemptId !== payload.attemptId) return;

                // Retire the signature immediately, but keep the review and the device lock
                // until the previous signing settles.
                state.isRetryPending = true;
                state.attemptId = payload.retryId;
                delete state.serializedTx;
                delete state.signedTx;
                delete state.resolvedEthereumNonce;
            })
            .addCase(sendFormActions.startAttempt, (state, { payload: attemptId }) => {
                // The Trezor still signs the payment in the review.
                if (state.isSigning) return;

                if (state.attemptId !== attemptId) delete state.isRetryPending;
                state.attemptId = attemptId;
                delete state.serializedTx;
                delete state.signedTx;
                delete state.resolvedEthereumNonce;
            })
            .addCase(sendFormActions.setIsSigning, (state, { payload: isSigning }) => {
                state.isSigning = isSigning;
            })
            .addCase(
                sendFormActions.storeSignedTransaction,
                (state, { payload: { serializedTx, signedTx, attemptId } }) => {
                    if (isGivenUp(state, attemptId)) return;

                    state.serializedTx = serializedTx;
                    state.signedTx = signedTx;
                },
            )
            .addCase(sendFormActions.storeResolvedEthereumNonce, (state, { payload: nonce }) => {
                state.resolvedEthereumNonce = nonce;
            })
            .addCase(sendFormActions.discardTransaction, state => {
                delete state.attemptId;
                delete state.isRetryPending;
                delete state.precomposedTx;
                delete state.precomposedForm;
                delete state.serializedTx;
                delete state.signedTx;
                delete state.accountKey;
                delete state.resolvedEthereumNonce;
            })
            .addCase(sendFormActions.clearSignedTransactionData, state => {
                delete state.serializedTx;
                delete state.signedTx;
                // Otherwise a retry after a failed push would briefly show the previous attempt's
                // nonce in the review modal before signing resolves and stores a fresh one.
                delete state.resolvedEthereumNonce;
            })
            .addCase(sendFormActions.sendRaw, (state, { payload: sendRaw }) => {
                state.sendRaw = sendRaw;
            })
            .addCase(sendFormActions.dispose, state => {
                delete state.sendRaw;
                delete state.attemptId;
                delete state.isRetryPending;
                delete state.precomposedTx;
                delete state.precomposedForm;
                delete state.serializedTx;
                delete state.signedTx;
                delete state.accountKey;
                delete state.resolvedEthereumNonce;
            })
            .addCase(extra.actionTypes.storageLoad, extra.reducers.storageLoadFormDrafts)
            .addCase(accountsActions.removeAccount, (state, { payload }) => {
                payload.forEach(account => {
                    delete state.drafts[account.key];
                });
            });
    },
);
