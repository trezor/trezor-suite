import { isRejected } from '@reduxjs/toolkit';

import { getTransactionCreatedEventPayload, events as sharedEvents } from '@suite-common/analytics';
import { type DeviceRootState, deviceActions, selectDevicePath } from '@suite-common/device';
import {
    type MevProtectionRootState,
    selectIsMevProtectionFeatureEnabled,
} from '@suite-common/mev';
import { type TokenAddress } from '@suite-common/tokens';
import {
    type AccountsRootState,
    type EnhancePrecomposedTransactionThunkDeps,
    type EnhancePrecomposedTransactionThunkState,
    type PushSendFormTransactionThunkDeps,
    type PushSendFormTransactionThunkState,
    type PushTransactionError,
    type SendRootState,
    type SignTransactionThunkDeps,
    type SignTransactionThunkState,
    type SignTransactionTimeoutError,
    enhancePrecomposedTransactionThunk,
    pushSendFormTransactionThunk,
    selectAccountByKey,
    selectIsMevProtectionEnabled,
    selectSendFormDraftByKey,
    selectSendFormDrafts,
    sendFormActions,
    setBitcoinAmountUnits,
    signTransactionThunk,
} from '@suite-common/wallet-core';
import { type Account, type AccountKey, type FormState } from '@suite-common/wallet-types';
import { hasNetworkFeatures } from '@suite-common/wallet-utils';
import { type NativeAnalyticsDep, events } from '@suite-native/analytics';
import { requestPrioritizedDeviceAccess } from '@suite-native/device-mutex';
import { type TokensRootState, selectAccountTokenSymbol } from '@suite-native/tokens';
import {
    type AddTransactionLabelingThunkDeps,
    type AddTransactionLabelingThunkState,
    type UpdateSelectedFeeLevelThunkParams,
    addTransactionLabelingThunk,
} from '@suite-native/transaction-management';
import { type BlockbookTransaction } from '@trezor/blockchain-link-types';
import {
    type GeneralPrecomposedTransactionFinal,
    type SignTransactionError,
} from '@trezor/network-module-suite-common-types';
import { type WithServices, createThunk } from '@trezor/redux-utils';
import { type Ok } from '@trezor/type-utils';
import { isNotNull, isNotNullOrUndefined, typedObjectKeys } from '@trezor/utils';

import { SEND_MODULE_PREFIX } from './constants';

export type SignTransactionNativeThunkState = AccountsRootState &
    SendRootState &
    EnhancePrecomposedTransactionThunkState &
    SignTransactionThunkState;

export type SignTransactionNativeThunkDeps = EnhancePrecomposedTransactionThunkDeps &
    SignTransactionThunkDeps;

export const signTransactionNativeThunk = createThunk<
    BlockbookTransaction | undefined,
    {
        accountKey: AccountKey;
        feeLevel: GeneralPrecomposedTransactionFinal;
        tokenContract?: TokenAddress;
        // Overrides the account's send draft, for flows that sign a form state which was never
        // stored as a draft (e.g. a composed cancel transaction).
        formState?: FormState;
    },
    {
        rejectValue: SignTransactionError | SignTransactionTimeoutError | undefined;
        state: SignTransactionNativeThunkState;
        extra: SignTransactionNativeThunkDeps;
    }
>(
    `${SEND_MODULE_PREFIX}/signTransactionNativeThunk`,
    async (
        { accountKey, tokenContract, feeLevel, formState: providedFormState },
        { dispatch, rejectWithValue, fulfillWithValue, getState },
    ) => {
        const account = selectAccountByKey(getState(), accountKey);
        const formState =
            providedFormState ?? selectSendFormDraftByKey(getState(), accountKey, tokenContract);

        if (!account || !formState)
            return rejectWithValue({
                error: 'sign-transaction-failed',
                message: 'Account or form draft not found.',
            });

        // prepare transaction with select fee level
        const precomposedTransaction = await dispatch(
            enhancePrecomposedTransactionThunk({
                transactionFormValues: formState,
                precomposedTransaction: feeLevel,
                selectedAccount: account,
            }),
        ).unwrap();

        if (!precomposedTransaction)
            return rejectWithValue({
                error: 'sign-transaction-failed',
                message: 'Unable to precompose transaction for signing.',
            });
        const deviceAccessResponse = await requestPrioritizedDeviceAccess(() =>
            dispatch(
                signTransactionThunk({
                    formState,
                    precomposedTransaction,
                    selectedAccount: account,
                }),
            ),
        );

        if (!deviceAccessResponse.success) {
            return rejectWithValue({
                error: 'sign-transaction-failed',
                message: 'Prioritized device access failed.',
            });
        }

        const signTransactionResponse = deviceAccessResponse.payload;

        if (isRejected(signTransactionResponse)) {
            return rejectWithValue(signTransactionResponse.payload);
        }

        return fulfillWithValue(signTransactionResponse.payload.signedTx);
    },
);

type CleanupSendFormThunkParams = {
    accountKey: AccountKey;
    tokenContract?: TokenAddress;
    shouldDeleteDraft?: boolean;
};

export type CleanupSendFormThunkState = DeviceRootState;

export const cleanupSendFormThunk = createThunk<
    void,
    CleanupSendFormThunkParams,
    { state: CleanupSendFormThunkState }
>(
    `${SEND_MODULE_PREFIX}/cleanupSendFormThunk`,
    ({ accountKey, tokenContract, shouldDeleteDraft = true }, { dispatch, getState }) => {
        const devicePath = selectDevicePath(getState());

        dispatch(sendFormActions.dispose());

        if (shouldDeleteDraft) dispatch(sendFormActions.removeDraft({ accountKey, tokenContract }));

        // todo: maybe not needed anymore
        dispatch(deviceActions.removeButtonRequests({ path: devicePath }));
    },
);

type RemoveSendFormDraftsSupportingAmountUnitThunkState = AccountsRootState & SendRootState;

const removeSendFormDraftsSupportingAmountUnitThunk = createThunk<
    void,
    void,
    { state: RemoveSendFormDraftsSupportingAmountUnitThunkState }
>(
    `${SEND_MODULE_PREFIX}/removeSendFormDraftsSupportingAmountUnitThunk`,
    (_, { dispatch, getState }) => {
        const sendFormDrafts = selectSendFormDrafts(getState());
        // Draft keys may include tokenContract, but no token networks use amount-unit, so it's fine (for now).
        const accountKeys = typedObjectKeys(sendFormDrafts);

        accountKeys.forEach(accountKey => {
            const account = selectAccountByKey(getState(), accountKey as AccountKey); // Todo: is this cast correct? https://github.com/trezor/trezor-suite/issues/24918
            if (account && hasNetworkFeatures(account, 'amount-unit')) {
                dispatch(sendFormActions.removeDraft({ accountKey: accountKey as AccountKey })); // Todo: is this cast correct? https://github.com/trezor/trezor-suite/issues/24918
            }
        });
    },
);

export type SetBitcoinAmountUnitsNativeThunkState = AccountsRootState & SendRootState;

export const setBitcoinAmountUnitsNativeThunk = createThunk<
    void,
    Parameters<typeof setBitcoinAmountUnits>[0],
    { state: SetBitcoinAmountUnitsNativeThunkState }
>(`${SEND_MODULE_PREFIX}/setBitcoinAmountUnitsNativeThunk`, (amountUnit, { dispatch }) => {
    dispatch(setBitcoinAmountUnits(amountUnit));
    // A draft holds its amounts in the unit they were typed in.
    dispatch(removeSendFormDraftsSupportingAmountUnitThunk());
});

export type UpdateSelectedFeeLevelThunkState = SendRootState;

export const updateSelectedFeeLevelThunk = createThunk<
    void,
    UpdateSelectedFeeLevelThunkParams,
    { state: UpdateSelectedFeeLevelThunkState }
>(
    `${SEND_MODULE_PREFIX}/updateSelectedFeeLevelThunk`,
    (
        {
            accountKey,
            tokenContract,
            feeLevelLabel,
            feePerUnit,
            feeLimit,
            maxFeePerGas,
            maxPriorityFeePerGas,
        },
        { dispatch, getState },
    ) => {
        const draft = selectSendFormDraftByKey(getState(), accountKey, tokenContract);

        if (!draft) throw Error('Draft not found.');
        const draftCopy = { ...draft };

        draftCopy.selectedFee = feeLevelLabel;
        if (feePerUnit) {
            draftCopy.feePerUnit = feePerUnit;
        }
        if (feeLimit) {
            draftCopy.feeLimit = feeLimit;
        }

        if (maxFeePerGas) {
            draftCopy.maxFeePerGas = maxFeePerGas;
        }
        if (maxPriorityFeePerGas) {
            draftCopy.maxPriorityFeePerGas = maxPriorityFeePerGas;
        }

        dispatch(sendFormActions.storeDraft({ accountKey, tokenContract, formState: draftCopy }));
    },
);

type SendTransactionThunkParams = {
    selectedAccount: Account;
    wasAppLeftDuringReview: boolean;
    tokenContract?: TokenAddress;
};

export type SendTransactionThunkState = MevProtectionRootState &
    TokensRootState &
    PushSendFormTransactionThunkState &
    AddTransactionLabelingThunkState;

export type SendTransactionThunkDeps = PushSendFormTransactionThunkDeps &
    AddTransactionLabelingThunkDeps &
    WithServices<NativeAnalyticsDep>;

export const sendTransactionThunk = createThunk<
    Ok<{ txid: string }>,
    SendTransactionThunkParams,
    {
        rejectValue: PushTransactionError;
        state: SendTransactionThunkState;
        extra: SendTransactionThunkDeps;
    }
>(
    `${SEND_MODULE_PREFIX}/sendTransactionThunk`,
    async (
        { selectedAccount, wasAppLeftDuringReview, tokenContract },
        { dispatch, getState, rejectWithValue, fulfillWithValue, extra },
    ) => {
        const isMevProtectionEnabled =
            selectIsMevProtectionEnabled(getState()) &&
            selectIsMevProtectionFeatureEnabled(getState());
        const sendResponse = await dispatch(
            pushSendFormTransactionThunk({ selectedAccount, isMevProtectionEnabled }),
        );

        if (sendResponse.payload === undefined) {
            return rejectWithValue({
                error: 'push-transaction-failed',
                message: 'Payload is undefined.',
            });
        }

        if (!('success' in sendResponse.payload)) {
            return rejectWithValue(sendResponse.payload);
        }

        const formValues = selectSendFormDraftByKey(getState(), selectedAccount.key, tokenContract);

        if (isNotNull(formValues)) {
            await dispatch(
                addTransactionLabelingThunk({
                    txId: sendResponse.payload.payload.txid,
                    selectedAccount,
                }),
            );

            const tokenSymbol = selectAccountTokenSymbol(
                getState(),
                selectedAccount.key,
                tokenContract,
            );

            extra.services.analytics.report({
                type: events.sendTransactionDispatchedEvent.name,
                payload: {
                    symbol: selectedAccount.symbol,
                    tokenAddresses: tokenContract ? [tokenContract] : undefined,
                    tokenSymbols: tokenSymbol ? [tokenSymbol] : undefined,
                    outputsCount: formValues.outputs.length,
                    selectedFee: formValues.selectedFee ?? 'normal',
                    hasDestinationTag: isNotNullOrUndefined(formValues.destinationTag),
                    wasAppLeftDuringReview,
                },
            });

            extra.services.analytics.report({
                type: sharedEvents.transactionCreatedEvent.name,
                payload: getTransactionCreatedEventPayload({
                    action: 'sent',
                    account: selectedAccount,
                    precomposedForm: formValues,
                    tokens: tokenSymbol ?? '',
                }),
            });
        }

        return fulfillWithValue(sendResponse.payload);
    },
);
