import { G } from '@mobily/ts-belt';
import { isRejected } from '@reduxjs/toolkit';

import { type DeviceRootState, selectSelectedDevice } from '@suite-common/device';
import { type OnModalCancelDep } from '@suite-common/suite-types';
import { notificationsActions } from '@suite-common/toast-notifications';
import { type NetworkSymbol, getNetwork } from '@suite-common/wallet-config';
import {
    type Account,
    type AccountKey,
    type ComposeActionContext,
    type FormState,
    type GeneralPrecomposedTransactionFinal,
    type PrecomposedLevels,
    type PrecomposedLevelsCardano,
    type PrecomposedTransactionFinal,
    type PrecomposedTransactionFinalBumpFeeRbf,
    type PrecomposedTransactionFinalCancelRbf,
    type PrecomposedTransactionFinalCardano,
} from '@suite-common/wallet-types';
import {
    asAmountSubunit,
    convertAmountSubunitsToUnits,
    convertAmountUnitsToSubunits,
    formatNetworkAmount,
    getAccountDecimals,
    getEvmTransactionTextSignature,
    getPendingAccount,
    getStakeType,
    hasNetworkFeatures,
    isAllowanceUnlimited,
    isCardanoTx,
    isEvmApprovalTxByTextSignature,
    isEvmYieldTxByTextSignature,
    isExchangeTradingForm,
    isRbfCancelTransaction,
    isRbfTransaction,
    subunitsToUnits,
    tryGetAccountIdentity,
} from '@suite-common/wallet-utils';
import { TrezorBlockchain, normalizeBlockchainError } from '@trezor/blockchain-core';
import { type BlockbookTransaction } from '@trezor/blockchain-link-types';
import TrezorConnect, { type PROTO } from '@trezor/connect';
import {
    type DefinitionsChannel,
    asCoinSymbol,
    getDefinitionsVersionForFirmware,
    getEthereumDefinitionsBaseUrl,
} from '@trezor/connect-common';
import { getSolanaTokenDefinition } from '@trezor/connect-core/src/api/solana/solanaDefinitions';
import { type Getter } from '@trezor/dependency-injection';
import { getFirmwareVersionArray } from '@trezor/device-utils';
import { Calldata } from '@trezor/network-ethereum-suite-common';
import { type ActionsFromAsyncThunk, createThunk } from '@trezor/redux-utils';
import { type Ok, err, exhaustive } from '@trezor/type-utils';
import { BigNumber, cloneObject, typedObjectEntries } from '@trezor/utils';

import { sendFormActions } from './sendFormActions';
import {
    composeBitcoinTransactionFeeLevelsThunk,
    signBitcoinSendFormTransactionThunk,
} from './sendFormBitcoinThunks';
import {
    composeCardanoTransactionFeeLevelsThunk,
    signCardanoSendFormTransactionThunk,
} from './sendFormCardanoThunks';
import { SEND_MODULE_PREFIX, SIGNING_CANCELLED } from './sendFormConstants';
import {
    type ComposeEthereumTransactionFeeLevelsThunkState,
    composeEthereumTransactionFeeLevelsThunk,
    signEthereumSendFormTransactionThunk,
} from './sendFormEthereumThunks';
import { type SendRootState } from './sendFormReducer';
import {
    composeRippleStellarTransactionFeeLevelsThunk,
    signRippleStellarSendFormTransactionThunk,
} from './sendFormRippleStellarThunks';
import {
    selectIsSendReviewCancelled,
    selectPrecomposedSendForm,
    selectResolvedEthereumNonce,
    selectSendFormDrafts,
    selectSendPrecomposedTx,
    selectSendReviewRevision,
    selectSendSerializedTx,
} from './sendFormSelectors';
import {
    composeSolanaTransactionFeeLevelsThunk,
    signSolanaSendFormTransactionThunk,
} from './sendFormSolanaThunks';
import {
    type ComposeFeeLevelsError,
    type EnhanceTransactionError,
    type PushTransactionError,
    type SignTransactionError,
    type SignTransactionTimeoutError,
} from './sendFormTypes';
import { accountsActions } from '../accounts/accountsActions';
import { type AccountsRootState } from '../accounts/accountsReducer';
import { selectAccountByKey } from '../accounts/accountsSelectors';
import { type BlockchainRootState } from '../blockchain/blockchainReducer';
import {
    type SyncAccountsWithBlockchainThunkDeps,
    type SyncAccountsWithBlockchainThunkState,
    syncAccountsWithBlockchainThunk,
} from '../blockchain/blockchainThunks';
import {
    type HandleEarnTransactionReplacementThunkState,
    handleEarnTransactionReplacementThunk,
} from '../earn/earnTransactionsThunks';
import { type FeesRootState } from '../fees/feesReducer';
import {
    type WalletSettingsRootState,
    selectAreSatsAmountUnit,
    selectIsNetworkReserveEnabled,
} from '../settings/walletSettingsReducer';
import { transactionsActions } from '../transactions/transactionsActions';
import { type TransactionsRootState } from '../transactions/transactionsReducerTypes';
import {
    addFakePendingCardanoTxThunk,
    addFakePendingEvmTxThunk,
    addFakePendingSolanaSendTxThunk,
    addFakePendingSolanaStakeTxThunk,
    addFakePendingStellarTxThunk,
    addFakePendingTronSendTxThunk,
    addFakePendingTxThunk,
} from '../transactions/transactionsThunks';
import {
    composeTronTransactionFeeLevelsThunk,
    signTronSendFormTransactionThunk,
} from './tron/sendFormTronThunks';

type ConvertSendFormDraftsBtcAmountUnitsThunkParams = {
    selectedAccountKey?: AccountKey;
    isOnSendPage?: boolean;
};

type ConvertSendFormDraftsBtcAmountUnitsThunkState = AccountsRootState &
    SendRootState &
    WalletSettingsRootState;

export const convertSendFormDraftsBtcAmountUnitsThunk = createThunk<
    void,
    ConvertSendFormDraftsBtcAmountUnitsThunkParams,
    { state: ConvertSendFormDraftsBtcAmountUnitsThunkState }
>(
    `${SEND_MODULE_PREFIX}/convertSendFormDraftsBtcAmountUnitsThunk`,
    ({ selectedAccountKey, isOnSendPage }, { dispatch, getState, rejectWithValue }) => {
        const sendFormDrafts = selectSendFormDrafts(getState());
        const areSatsAmountUnit = selectAreSatsAmountUnit(getState());

        const draftEntries = typedObjectEntries(sendFormDrafts);

        if (G.isNullable(selectedAccountKey)) {
            return rejectWithValue('Account not found.');
        }

        draftEntries.forEach(([accountKey, draft]) => {
            // Todo: is this cast correct? https://github.com/trezor/trezor-suite/issues/24918
            const relatedAccount = selectAccountByKey(getState(), accountKey as AccountKey);

            const isSelectedAccount = selectedAccountKey === accountKey;

            if ((isSelectedAccount && isOnSendPage) || !relatedAccount) {
                return;
            }

            const areSatsSupported = hasNetworkFeatures(relatedAccount, 'amount-unit');

            const amountFormatter =
                areSatsAmountUnit && areSatsSupported
                    ? convertAmountUnitsToSubunits
                    : convertAmountSubunitsToUnits;

            const updatedDraft = cloneObject(draft);
            const amountDecimals = getAccountDecimals(relatedAccount.symbol);

            updatedDraft.outputs.forEach(output => {
                if (output.amount && areSatsSupported) {
                    output.amount = amountFormatter(output.amount, amountDecimals);
                }
            });

            dispatch(
                sendFormActions.storeDraft({
                    // Todo: is this cast correct? https://github.com/trezor/trezor-suite/issues/24918
                    accountKey: accountKey as AccountKey,
                    formState: updatedDraft,
                }),
            );
        });
    },
);

type CoinSpecificComposeResponse = ActionsFromAsyncThunk<
    | typeof composeBitcoinTransactionFeeLevelsThunk
    | typeof composeEthereumTransactionFeeLevelsThunk
    | typeof composeCardanoTransactionFeeLevelsThunk
    | typeof composeSolanaTransactionFeeLevelsThunk
    | typeof composeTronTransactionFeeLevelsThunk
>;

export type ComposeSendFormTransactionFeeLevelsThunkState = BlockchainRootState &
    DeviceRootState &
    WalletSettingsRootState &
    ComposeEthereumTransactionFeeLevelsThunkState;

export const composeSendFormTransactionFeeLevelsThunk = createThunk<
    PrecomposedLevels | PrecomposedLevelsCardano,
    { formState: FormState; composeContext: ComposeActionContext },
    {
        rejectValue: ComposeFeeLevelsError;
        state: ComposeSendFormTransactionFeeLevelsThunkState;
    }
>(
    `${SEND_MODULE_PREFIX}/composeSendFormTransactionThunk`,
    async ({ formState, composeContext }, { getState, dispatch, rejectWithValue }) => {
        const { account } = composeContext;
        let response: CoinSpecificComposeResponse | undefined;
        const isNetworkReserveEnabled = selectIsNetworkReserveEnabled(getState());

        const { networkType } = account;

        if (networkType === 'bitcoin') {
            response = await dispatch(
                composeBitcoinTransactionFeeLevelsThunk({
                    formState,
                    composeContext,
                }),
            );
        } else if (networkType === 'ethereum') {
            response = await dispatch(
                composeEthereumTransactionFeeLevelsThunk({
                    formState,
                    composeContext,
                    isNetworkReserveEnabled,
                }),
            );
        } else if (networkType === 'ripple' || networkType == 'stellar') {
            response = await dispatch(
                composeRippleStellarTransactionFeeLevelsThunk({
                    formState,
                    composeContext,
                }),
            );
        } else if (networkType === 'cardano') {
            response = await dispatch(
                composeCardanoTransactionFeeLevelsThunk({ formState, composeContext }),
            );
        } else if (networkType === 'solana') {
            response = await dispatch(
                composeSolanaTransactionFeeLevelsThunk({
                    formState,
                    composeContext,
                    isNetworkReserveEnabled,
                }),
            );
        } else if (networkType === 'tron') {
            response = await dispatch(
                composeTronTransactionFeeLevelsThunk({ formState, composeContext }),
            );
        } else {
            return exhaustive(networkType);
        }

        if (isRejected(response) || !response?.payload) {
            return rejectWithValue(
                response?.payload ?? {
                    error: 'fee-levels-compose-failed',
                    message: isRejected(response) ? response.error.message : undefined,
                },
            );
        }

        return response.payload;
    },
);

export type CancelSignSendFormTransactionThunkState = SendRootState;

export type CancelSignSendFormTransactionThunkDeps = {
    actions: OnModalCancelDep;
};

export const cancelSignSendFormTransactionThunk = createThunk<
    void,
    void,
    {
        state: CancelSignSendFormTransactionThunkState;
        extra: CancelSignSendFormTransactionThunkDeps;
        rejectValue: string;
    }
>(
    `${SEND_MODULE_PREFIX}/cancelSignSendFormTransactionThunk`,
    (_, { dispatch, getState, extra, rejectWithValue }) => {
        const {
            actions: { onModalCancel },
        } = extra;
        const serializedTx = selectSendSerializedTx(getState());
        dispatch(sendFormActions.discardTransaction());
        // if transaction is not signed yet interrupt signing in TrezorConnect
        if (!serializedTx) {
            TrezorConnect.cancel({ reason: 'tx-cancelled' });

            return;
        }
        // otherwise just close modal
        dispatch(onModalCancel());

        return rejectWithValue('No active signing process found.');
    },
);

type SynchronizeSentTransactionThunkParams = {
    selectedAccount: Account;
    precomposedTransaction: GeneralPrecomposedTransactionFinal;
    precomposedForm?: FormState;
    txid: string;
    // The nonce the EVM tx was actually signed with. Forwarded to the fake pending tx so it
    // shows the true nonce instead of a value re-derived from the pending-inclusive
    // account.misc.nonce (which reads one too high until the backend picks up the real tx).
    ethereumNonce?: string;
};

export type SynchronizeSentTransactionThunkState = FeesRootState &
    SendRootState &
    SyncAccountsWithBlockchainThunkState;

export type SynchronizeSentTransactionThunkDeps = SyncAccountsWithBlockchainThunkDeps;

export const synchronizeSentTransactionThunk = createThunk<
    void,
    SynchronizeSentTransactionThunkParams,
    {
        state: SynchronizeSentTransactionThunkState;
        extra: SynchronizeSentTransactionThunkDeps;
    }
>(
    `${SEND_MODULE_PREFIX}/synchronizePendingTransactionsThunk`,
    (
        { selectedAccount, precomposedTransaction, precomposedForm, txid, ethereumNonce },
        { dispatch },
    ) => {
        // notification from the backend may be delayed.
        // modify affected account balance.
        if (isCardanoTx(selectedAccount, precomposedTransaction)) {
            const pendingAccount = getPendingAccount({
                account: selectedAccount,
                tx: precomposedTransaction,
                txid,
            });
            if (pendingAccount) {
                // manually add fake pending tx as we don't have the data about mempool txs
                dispatch(
                    addFakePendingCardanoTxThunk({
                        precomposedTransaction,
                        txid,
                        account: selectedAccount,
                    }),
                );
                dispatch(accountsActions.updateAccount(pendingAccount));
            }

            return;
        }

        const { networkType } = selectedAccount;

        switch (networkType) {
            case 'bitcoin':
                dispatch(
                    addFakePendingTxThunk({
                        precomposedTransaction,
                        account: selectedAccount,
                    }),
                );
                break;
            case 'ethereum':
                // manually add fake pending tx as we don't have the data about mempool txs
                dispatch(
                    addFakePendingEvmTxThunk({
                        precomposedTransaction,
                        precomposedForm,
                        txid,
                        account: selectedAccount,
                        ethereumNonce,
                    }),
                );
                dispatch(accountsActions.updateAccount(selectedAccount));

                // EVM cancel/bump: when the precomposed tx replaces a prior pending tx (identified by
                // prevTxid), evict the old tx from the store immediately. The backend notification is
                // delayed, and keeping the replaced tx visible would show the user a stale pending entry.
                // TrezorBlockchain.getTransactions is called to confirm the old tx is truly gone from the
                // mempool before the local removal takes effect; its response is not awaited because we
                // dispatch removeTransaction optimistically and the backend will correct any discrepancy
                // on the next account sync.
                if ('prevTxid' in precomposedTransaction && precomposedTransaction.prevTxid) {
                    const { prevTxid } = precomposedTransaction;
                    void TrezorBlockchain.getTransactions({
                        txs: [prevTxid],
                        coin: asCoinSymbol(selectedAccount.symbol),
                    });
                    dispatch(
                        transactionsActions.removeTransaction({
                            account: selectedAccount,
                            txs: [{ txid: prevTxid }],
                        }),
                    );
                }

                // Kick the periodic sync chain: external-backend EVM networks get no block-driven
                // syncs and the confirmation notification can be missed, so the self-re-arming
                // per-symbol sync is the guaranteed path from pending to confirmed — make sure it
                // is running now that a pending tx exists. The fake pending tx added above carries
                // a deadline, so the immediate fetch keeps it until the backend picks up the real tx.
                dispatch(syncAccountsWithBlockchainThunk(selectedAccount.symbol));
                break;
            case 'tron':
                dispatch(
                    addFakePendingTronSendTxThunk({
                        precomposedTransaction,
                        txid,
                        account: selectedAccount,
                    }),
                );

                dispatch(syncAccountsWithBlockchainThunk(selectedAccount.symbol));
                break;
            case 'solana': {
                // Solana backends only report a tx once it is confirmed and indexed, so without a
                // fake pending tx a just-broadcast transaction is missing from the store until then.
                const stakeType = precomposedForm ? getStakeType(precomposedForm) : null;

                if (stakeType) {
                    dispatch(
                        addFakePendingSolanaStakeTxThunk({
                            precomposedTransaction,
                            stakeType,
                            txid,
                            account: selectedAccount,
                        }),
                    );
                } else {
                    dispatch(
                        addFakePendingSolanaSendTxThunk({
                            precomposedTransaction,
                            txid,
                            account: selectedAccount,
                        }),
                    );
                }

                dispatch(syncAccountsWithBlockchainThunk(selectedAccount.symbol));
                break;
            }
            case 'cardano':
            case 'ripple':
                // there is no point in fetching account data right after tx submit
                //  as the account will update only after the tx is confirmed
                dispatch(syncAccountsWithBlockchainThunk(selectedAccount.symbol));
                break;
            case 'stellar':
                // RPC has applied the transaction before the submit resolves; Horizon lists it later.
                dispatch(
                    addFakePendingStellarTxThunk({
                        precomposedTransaction,
                        memo: precomposedForm?.destinationTag,
                        txid,
                        account: selectedAccount,
                    }),
                );
                dispatch(syncAccountsWithBlockchainThunk(selectedAccount.symbol));
                break;
            default:
                exhaustive(networkType);
        }
    },
);

export type PushSendFormTransactionThunkState = HandleEarnTransactionReplacementThunkState &
    SynchronizeSentTransactionThunkState;

export type PushSendFormTransactionThunkDeps = {
    actions: OnModalCancelDep;
} & SyncAccountsWithBlockchainThunkDeps;

export const pushSendFormTransactionThunk = createThunk<
    Ok<{ txid: string }>,
    {
        selectedAccount: Account;
        isMevProtectionEnabled: boolean;
        shouldShowApprovalToast?: boolean;
    },
    {
        rejectValue: PushTransactionError;
        state: PushSendFormTransactionThunkState;
        extra: PushSendFormTransactionThunkDeps;
    }
>(
    `${SEND_MODULE_PREFIX}/pushSendFormTransactionThunk`,
    async (
        { selectedAccount, isMevProtectionEnabled, shouldShowApprovalToast = true },
        { dispatch, getState, extra, rejectWithValue, fulfillWithValue },
    ) => {
        const {
            actions: { onModalCancel },
        } = extra;
        const precomposedForm = selectPrecomposedSendForm(getState());
        const precomposedTransaction = selectSendPrecomposedTx(getState());
        const serializedTx = selectSendSerializedTx(getState());
        const device = selectSelectedDevice(getState());
        // Read the signed-with nonce before onModalCancel() so the fake pending tx (added in
        // synchronizeSentTransactionThunk) shows the true nonce rather than a re-derived one.
        const resolvedEthereumNonce = selectResolvedEthereumNonce(getState());

        if (!serializedTx || !precomposedTransaction)
            return rejectWithValue({
                error: 'push-transaction-failed',
                message: 'Transaction not found.',
            });

        const pushTxResponse = await TrezorBlockchain.pushTransaction({
            tx: serializedTx.tx,
            coin: asCoinSymbol(serializedTx.symbol),
            identity: tryGetAccountIdentity(selectedAccount),
            disableAlternativeRPC: !isMevProtectionEnabled,
        }).catch((error: unknown) => err(normalizeBlockchainError(error)));

        // close modal regardless result
        dispatch(onModalCancel());

        const { token } = precomposedTransaction;
        const spentWithoutFee = !token
            ? new BigNumber(precomposedTransaction.totalSpent)
                  .minus(precomposedTransaction.fee)
                  .toString()
            : '0';

        const evmApprovalData = Calldata.evm.erc20.approve.decode(precomposedForm?.transactionData);
        const hasEarnToast =
            isRbfTransaction(precomposedTransaction) &&
            (await dispatch(
                handleEarnTransactionReplacementThunk({
                    account: selectedAccount,
                    device,
                    precomposedTransaction,
                    txid: pushTxResponse.success ? pushTxResponse.payload.txid : null,
                }),
            ).unwrap());

        if (pushTxResponse.success) {
            const { txid } = pushTxResponse.payload;

            if (evmApprovalData && token) {
                if (shouldShowApprovalToast) {
                    const amountString = evmApprovalData.amount.toString();
                    const isInfiniteApproval = isAllowanceUnlimited({
                        amount: amountString,
                        decimals: token.decimals,
                        isSubunit: true,
                    });
                    const amount = subunitsToUnits({
                        value: asAmountSubunit(new BigNumber(amountString)),
                        decimals: token.decimals,
                    }).toString();

                    dispatch(
                        notificationsActions.addToast({
                            type: evmApprovalData.amount === 0n ? 'tx-revoked' : 'tx-approved',
                            isInfiniteApproval,
                            amount,
                            token,
                            device,
                            descriptor: selectedAccount.descriptor,
                            symbol: selectedAccount.symbol,
                            txid,
                            style: { maxWidth: 'auto' },
                        }),
                    );
                }
            } else if (isExchangeTradingForm(precomposedForm?.trading)) {
                dispatch(
                    notificationsActions.addToast({
                        type: 'tx-exchange',
                        metadata: precomposedForm.trading,
                        amount: precomposedForm.trading.send.amount,
                        device,
                        descriptor: selectedAccount.descriptor,
                        symbol: selectedAccount.symbol,
                        txid,
                        style: { maxWidth: 'auto' },
                    }),
                );
            } else if (!hasEarnToast) {
                // The token amount, or the total amount without the fee, in main units.
                const sentAmount = token
                    ? subunitsToUnits({
                          value: asAmountSubunit(new BigNumber(precomposedTransaction.totalSpent)),
                          decimals: token.decimals,
                      }).toString()
                    : formatNetworkAmount(spentWithoutFee, selectedAccount.symbol);

                dispatch(
                    notificationsActions.addToast({
                        type: 'tx-sent',
                        amount: sentAmount,
                        device,
                        token,
                        descriptor: selectedAccount.descriptor,
                        symbol: selectedAccount.symbol,
                        txid,
                        style: { maxWidth: 'auto' },
                    }),
                );
            }

            dispatch(
                synchronizeSentTransactionThunk({
                    selectedAccount,
                    precomposedTransaction,
                    precomposedForm,
                    txid,
                    ethereumNonce: resolvedEthereumNonce,
                }),
            );
        } else {
            dispatch(
                notificationsActions.addToast({
                    type: 'broadcast-tx-error',
                    error: pushTxResponse.error.message,
                }),
            );
        }

        if (pushTxResponse.success) {
            return fulfillWithValue(pushTxResponse);
        }

        const isPendingConflict = pushTxResponse.error.message.includes(
            'could not replace existing tx',
        );

        return rejectWithValue({
            error: isPendingConflict
                ? 'push-transaction-pending-conflict'
                : 'push-transaction-failed',
            errorCode: pushTxResponse.error.code,
            message: pushTxResponse.error.message,
        });
    },
);

// this could be called at any time during signTransaction or pushTransaction process (from TransactionReviewModal)
type PushSendFormRawTransactionThunkParams = {
    tx: string;
    symbol: NetworkSymbol;
    descriptor: string;
    identity?: string;
    isMevProtectionEnabled: boolean;
};

type PushSendFormRawTransactionThunkState = DeviceRootState & SyncAccountsWithBlockchainThunkState;

type PushSendFormRawTransactionThunkDeps = SyncAccountsWithBlockchainThunkDeps;

export const pushSendFormRawTransactionThunk = createThunk<
    boolean,
    PushSendFormRawTransactionThunkParams,
    {
        state: PushSendFormRawTransactionThunkState;
        extra: PushSendFormRawTransactionThunkDeps;
        rejectValue: string;
    }
>(
    `${SEND_MODULE_PREFIX}/pushSendFormRawTransactionThunk`,
    async (payload, { dispatch, getState, fulfillWithValue, rejectWithValue }) => {
        const sentTx = await TrezorBlockchain.pushTransaction({
            tx: payload.tx,
            coin: asCoinSymbol(payload.symbol),
            identity: payload.identity,
            disableAlternativeRPC: !payload.isMevProtectionEnabled,
        });

        if (sentTx.success) {
            dispatch(
                notificationsActions.addToast({
                    type: 'raw-tx-sent',
                    device: selectSelectedDevice(getState()),
                    descriptor: payload.descriptor,
                    symbol: payload.symbol,
                    txid: sentTx.payload.txid,
                    style: { maxWidth: 'auto' },
                }),
            );
            dispatch(syncAccountsWithBlockchainThunk(payload.symbol));

            return fulfillWithValue(true);
        } else {
            console.warn(sentTx.error.message);

            dispatch(
                notificationsActions.addToast({
                    type: 'broadcast-tx-error',
                    error: sentTx.error.message,
                }),
            );

            return rejectWithValue(sentTx.error.message);
        }
    },
);

type CoinSpecificSignResponse = ActionsFromAsyncThunk<
    | typeof signBitcoinSendFormTransactionThunk
    | typeof signCardanoSendFormTransactionThunk
    | typeof signEthereumSendFormTransactionThunk
    | typeof signRippleStellarSendFormTransactionThunk
    | typeof signSolanaSendFormTransactionThunk
    | typeof signTronSendFormTransactionThunk
>;

type SignTransactionThunkParams = {
    formState: FormState;
    precomposedTransaction: PrecomposedTransactionFinal | PrecomposedTransactionFinalCardano;
    selectedAccount: Account;
    paymentRequests?: PROTO.PaymentRequest[];
    reviewRevision?: number;
};

export type SignTransactionThunkState = SendRootState &
    AccountsRootState &
    BlockchainRootState &
    DeviceRootState &
    TransactionsRootState &
    WalletSettingsRootState;

export const signTransactionThunk = createThunk<
    { serializedTx: string; signedTx?: BlockbookTransaction },
    SignTransactionThunkParams,
    {
        rejectValue: SignTransactionError | SignTransactionTimeoutError | undefined;
        state: SignTransactionThunkState;
    }
>(
    `${SEND_MODULE_PREFIX}/signTransactionThunk`,
    async (
        { formState, precomposedTransaction, selectedAccount, paymentRequests, reviewRevision },
        { dispatch, rejectWithValue, getState },
    ) => {
        const device = selectSelectedDevice(getState());

        if (!device || precomposedTransaction?.type !== 'final')
            return rejectWithValue({
                error: 'sign-transaction-failed',
                message: 'Invalid input data.',
            });

        let response: CoinSpecificSignResponse | undefined;

        // Type guard to differentiate between PrecomposedTransactionFinal and PrecomposedTransactionFinalCardano
        if (isCardanoTx(selectedAccount, precomposedTransaction)) {
            response = await dispatch(
                signCardanoSendFormTransactionThunk({
                    precomposedTransaction,
                    device,
                    selectedAccount,
                    paymentRequests,
                }),
            );
        } else {
            const { networkType } = selectedAccount;
            const thunkArguments = {
                formState,
                precomposedTransaction,
                selectedAccount,
                device,
                paymentRequests,
            };

            if (networkType === 'bitcoin') {
                response = await dispatch(signBitcoinSendFormTransactionThunk(thunkArguments));
            } else if (networkType === 'ethereum') {
                const revision = reviewRevision ?? selectSendReviewRevision(getState());
                if (selectIsSendReviewCancelled(getState(), reviewRevision))
                    return rejectWithValue(SIGNING_CANCELLED);

                response = await dispatch(signEthereumSendFormTransactionThunk(thunkArguments));

                if (selectIsSendReviewCancelled(getState(), revision))
                    return rejectWithValue(SIGNING_CANCELLED);
            } else if (networkType === 'solana') {
                response = await dispatch(signSolanaSendFormTransactionThunk(thunkArguments));
            } else if (['ripple', 'stellar'].includes(networkType)) {
                response = await dispatch(
                    signRippleStellarSendFormTransactionThunk(thunkArguments),
                );
            } else if (networkType === 'tron') {
                response = await dispatch(signTronSendFormTransactionThunk(thunkArguments));
            }
        }

        if (isRejected(response) || !response?.payload) {
            // catch manual error from TransactionReviewModal
            const message = response?.payload?.message ?? 'unknown-error';
            if (message === 'tx-timeout') {
                return rejectWithValue({
                    error: 'sign-transaction-timeout',
                    message: 'Signing process timed out.',
                });
            }

            if (message === 'tx-cancelled') {
                return rejectWithValue({
                    error: 'sign-transaction-failed',
                    errorCode: 'Method_Cancel',
                    message: 'User canceled the signing process.',
                });
            }

            dispatch(
                notificationsActions.addToast({
                    type: 'sign-tx-error',
                    error: message,
                }),
            );

            return rejectWithValue(response?.payload);
        }

        const { serializedTx } = response.payload;
        const signedTx =
            'signedTransaction' in response.payload
                ? response.payload.signedTransaction
                : undefined;

        if (response?.payload?.serializedTx)
            // store serializedTx in reducer (TrezorBlockchain.pushTransaction params) to be used in TransactionReviewModal and pushTransaction method
            dispatch(
                sendFormActions.storeSignedTransaction({
                    serializedTx: {
                        tx: serializedTx,
                        symbol: selectedAccount.symbol,
                    },
                    signedTx,
                }),
            );

        return { serializedTx, signedTx };
    },
);

export type EnhancePrecomposedTransactionThunkState = DeviceRootState & SendRootState;

export type EnhancePrecomposedTransactionThunkDeps = {
    services: {
        getDebugSettings: Getter<[], { definitionsChannel?: DefinitionsChannel }>;
    };
};

export const enhancePrecomposedTransactionThunk = createThunk<
    GeneralPrecomposedTransactionFinal,
    {
        transactionFormValues: FormState;
        precomposedTransaction: GeneralPrecomposedTransactionFinal;
        selectedAccount: Account;
        reviewRevision?: number;
    },
    {
        rejectValue: EnhanceTransactionError;
        state: EnhancePrecomposedTransactionThunkState;
        extra: EnhancePrecomposedTransactionThunkDeps;
    }
>(
    `${SEND_MODULE_PREFIX}/enhancePrecomposedTransactionThunk`,
    async (
        {
            transactionFormValues: formValues,
            precomposedTransaction,
            selectedAccount,
            reviewRevision,
        },
        { getState, dispatch, rejectWithValue, extra },
    ) => {
        const device = selectSelectedDevice(getState());
        const selectedAccountNetwork = getNetwork(selectedAccount.symbol);
        if (!device)
            return rejectWithValue({
                error: 'enhance-transaction-failed',
                message: 'Device not found',
            });

        const createRbfEnhancedTransaction = (): GeneralPrecomposedTransactionFinal => {
            if (!isCardanoTx(selectedAccount, precomposedTransaction) && formValues.rbfParams) {
                // A cancel (zero-value replace) tx is already tagged rbfType: 'cancel' by its own
                // compose step (e.g. useEthereumCancelTxCompose) — preserve that instead of always
                // relabeling as 'bump-fee', which mislabels the review modal/analytics for cancels.
                if (isRbfCancelTransaction(precomposedTransaction)) {
                    const enhancedCancelPrecomposedTx: PrecomposedTransactionFinalCancelRbf = {
                        ...precomposedTransaction,
                        rbfType: 'cancel',
                        prevTxid: formValues.rbfParams.txid,
                    };

                    return enhancedCancelPrecomposedTx;
                }

                const enhancedRbfPrecomposedTx: PrecomposedTransactionFinalBumpFeeRbf = {
                    ...precomposedTransaction,
                    rbfType: 'bump-fee',
                    prevTxid: formValues.rbfParams.txid,
                    feeDifference: new BigNumber(precomposedTransaction.fee)
                        .minus(
                            formValues.rbfParams.type === 'bitcoin'
                                ? formValues.rbfParams.baseFee
                                : 0,
                        )
                        .toFixed(),
                    useNativeRbf: selectedAccount.networkType === 'bitcoin',
                };

                return enhancedRbfPrecomposedTx;
            }

            return precomposedTransaction;
        };

        let enhancedPrecomposedTransaction = createRbfEnhancedTransaction();

        // Contract calldata (e.g. DEX swap) must not carry `token` on the precomposed object:
        // signing uses prepareEthereumTransaction, which would replace calldata with an ERC-20
        // transfer if `token` is set.
        const sig = getEvmTransactionTextSignature(formValues.transactionData);
        if (
            selectedAccount.networkType === 'ethereum' &&
            formValues.transactionData &&
            !isEvmApprovalTxByTextSignature(sig) &&
            !isEvmYieldTxByTextSignature(sig)
        ) {
            enhancedPrecomposedTransaction = cloneObject(enhancedPrecomposedTransaction);
            delete (enhancedPrecomposedTransaction as { token?: unknown }).token;
        }

        let isTokenKnown;
        if (
            !isCardanoTx(selectedAccount, enhancedPrecomposedTransaction) &&
            selectedAccount.networkType === 'ethereum' &&
            enhancedPrecomposedTransaction.token?.contract &&
            selectedAccountNetwork.chainId
        ) {
            // Probe the same definitions Connect will send to the device.
            const baseUrl = getEthereumDefinitionsBaseUrl(
                getDefinitionsVersionForFirmware(getFirmwareVersionArray(device) ?? undefined),
                extra.services.getDebugSettings().definitionsChannel,
            );
            isTokenKnown = await fetch(
                `${baseUrl}/chain-id/${selectedAccountNetwork.chainId}/token-${enhancedPrecomposedTransaction.token.contract.substring(2).toLowerCase()}.dat`,
                { method: 'HEAD' },
            )
                .then(response => response.ok)
                .catch(() => false);
        }

        if (
            selectedAccount.networkType === 'solana' &&
            enhancedPrecomposedTransaction.token?.contract
        ) {
            const tokenDefinition = await getSolanaTokenDefinition({
                mintAddress: enhancedPrecomposedTransaction.token.contract,
            });

            isTokenKnown = !!tokenDefinition;
        }

        if (selectIsSendReviewCancelled(getState(), reviewRevision)) {
            return rejectWithValue({
                error: 'enhance-transaction-failed',
                message: SIGNING_CANCELLED.message,
            });
        }

        dispatch(
            sendFormActions.storePrecomposedTransaction({
                formState: formValues,
                precomposedTransaction: {
                    ...enhancedPrecomposedTransaction,
                    createdTimestamp: new Date().getTime(),
                    isTokenKnown,
                },
                accountKey: selectedAccount.key,
            }),
        );

        return enhancedPrecomposedTransaction;
    },
);
