import { type Dispatch, type UnknownAction } from '@reduxjs/toolkit';
import { type ThunkDispatch } from 'redux-thunk';

import {
    type DesktopAnalyticsDep,
    type StakingCardanoPoolDelegationPayload,
    events,
} from '@suite/analytics';
import {
    MODAL_CONTEXT_DEVICE,
    MODAL_CONTEXT_NONE,
    MODAL_CONTEXT_USER,
    type ModalRootState,
    closeModal,
    openDeferredModal,
    openModal,
    preserveModal,
    selectIsTransactionReviewActive,
    selectModal,
    selectUserContextModalPayload,
} from '@suite/modal';
import { getTransactionCreatedEventPayload } from '@suite-common/analytics';
import { type DeviceRootState, selectSelectedDevice } from '@suite-common/device';
import { type StakingRootState } from '@suite-common/earn-staking';
import {
    type MevProtectionRootState,
    selectIsMevProtectionFeatureEnabled,
} from '@suite-common/mev';
import { type QueryClientDep } from '@suite-common/react-query';
import { EarnFlow } from '@suite-common/suite-types/src/staking';
import { notificationsActions } from '@suite-common/toast-notifications';
import {
    type BlockchainRootState,
    type EthereumGetCurrentNonceThunkState,
    type ReplaceTransactionThunkState,
    type StakeRootState,
    type SyncAccountsWithBlockchainThunkDeps,
    type SyncAccountsWithBlockchainThunkState,
    type WalletSettingsRootState,
    addFakePendingCardanoTxThunk,
    addFakePendingSolanaStakeTxThunk,
    isSupportedAdaStakingNetworkSymbol,
    isSupportedEthStakingNetworkSymbol,
    isSupportedSolStakingNetworkSymbol,
    notifyEarnTransactionBroadcastThunk,
    replaceTransactionThunk,
    selectAccountByKey,
    selectIsMevProtectionEnabled,
    selectStake,
    selectStakeAccount,
    stakeActions,
    syncAccountsWithBlockchainThunk,
    transactionsActions,
} from '@suite-common/wallet-core';
import {
    type Account,
    type AccountKey,
    type ComposeActionContext,
    type PrecomposedTransactionFinal,
    type StakeFormState,
    type StakeType,
    type WalletAccountTransaction,
} from '@suite-common/wallet-types';
import {
    isCardanoTx,
    isRbfBumpFeeTransaction,
    tryGetAccountIdentity,
} from '@suite-common/wallet-utils';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import TrezorConnect, { type DeviceUniquePath } from '@trezor/connect';
import { asCoinSymbol } from '@trezor/connect-common';
import { type SerializedError } from '@trezor/connect-common/src/constants/errors';
import { type WithServices } from '@trezor/redux-utils';
import { type Err } from '@trezor/type-utils';

import * as stakeFormCardanoActions from './stake/stakeFormCardanoActions';
import * as stakeFormEthereumActions from './stake/stakeFormEthereumActions';
import * as stakeFormSolanaActions from './stake/stakeFormSolanaActions';

type ComposeTransactionThunkState = BlockchainRootState &
    StakeRootState &
    StakingRootState &
    stakeFormSolanaActions.ComposeTransactionThunkState;

type ComposeTransactionThunkDeps = stakeFormSolanaActions.ComposeTransactionThunkDeps &
    WithServices<QueryClientDep>;

export const composeTransaction =
    (formValues: StakeFormState, formState: ComposeActionContext) =>
    (
        dispatch: ThunkDispatch<
            ComposeTransactionThunkState,
            ComposeTransactionThunkDeps,
            UnknownAction
        >,
    ) => {
        const { account } = formState;

        if (isSupportedEthStakingNetworkSymbol(account.symbol)) {
            return dispatch(stakeFormEthereumActions.composeTransaction(formValues, formState));
        }

        if (isSupportedSolStakingNetworkSymbol(account.symbol)) {
            return dispatch(stakeFormSolanaActions.composeTransactionThunk(formValues, formState));
        }

        if (isSupportedAdaStakingNetworkSymbol(account.symbol)) {
            return dispatch(stakeFormCardanoActions.composeTransactionThunk(formValues, formState));
        }

        return Promise.resolve(undefined);
    };

const openStakingModal = (stakeType: StakeType, account: Account) => {
    switch (stakeType) {
        case 'stake':
            return openModal({ type: stakeType, flow: EarnFlow.Stake, account });
        case 'unstake':
            return openModal({ type: stakeType, accountKey: account.key });
        case 'claim':
            return openModal({ type: stakeType, account });
        case 'change-delegate':
            return openModal({ type: stakeType });
    }
};

// this could be called at any time during signTransaction or pushTransaction process (from TransactionReviewModal)
const getCardanoDialogOwner = (
    modal: ModalRootState['modal'],
    stakingForm: ReturnType<typeof selectUserContextModalPayload>,
    devicePath: DeviceUniquePath,
) => {
    switch (modal.context) {
        case MODAL_CONTEXT_USER:
            return modal.payload === stakingForm ? stakingForm : undefined;
        case MODAL_CONTEXT_DEVICE:
            return modal.device.path === devicePath ? modal.requestId || modal : undefined;
        case MODAL_CONTEXT_NONE:
            return modal;
        default:
            return undefined;
    }
};

type CancelSignTxThunkState = StakeRootState;

export const cancelSignTxThunk =
    () => (dispatch: Dispatch<UnknownAction>, getState: () => CancelSignTxThunkState) => {
        const { serializedTx } = selectStake(getState());
        dispatch(stakeActions.requestSignTransaction());
        dispatch(stakeActions.requestPushTransaction());
        // if transaction is not signed yet interrupt signing in TrezorConnect
        if (!serializedTx) {
            TrezorConnect.cancel({ reason: 'tx-cancelled' });

            return;
        }
        dispatch(closeModal());
    };

type PushTransactionThunkState = DeviceRootState &
    MevProtectionRootState &
    ReplaceTransactionThunkState &
    StakeRootState &
    SyncAccountsWithBlockchainThunkState &
    WalletSettingsRootState;

type PushTransactionThunkDeps = WithServices<DesktopAnalyticsDep> &
    SyncAccountsWithBlockchainThunkDeps;

// private, called from signTransaction only
const pushTransactionThunk =
    (stakeType: StakeType, cardanoPoolDelegation?: StakingCardanoPoolDelegationPayload) =>
    async (
        dispatch: ThunkDispatch<PushTransactionThunkState, PushTransactionThunkDeps, UnknownAction>,
        getState: () => PushTransactionThunkState,
        extra: PushTransactionThunkDeps,
    ) => {
        const { serializedTx, precomposedTx } = selectStake(getState());
        const account = selectStakeAccount(getState());
        const device = selectSelectedDevice(getState());
        const isMevProtectionEnabled = selectIsMevProtectionEnabled(getState());
        const isMevProtectionFeatureEnabled = selectIsMevProtectionFeatureEnabled(getState());

        if (!serializedTx || !precomposedTx || !account) return;

        const sentTx = await TrezorBlockchain.pushTransaction({
            tx: serializedTx.tx,
            coin: asCoinSymbol(account.symbol),
            identity: tryGetAccountIdentity(account),
            disableAlternativeRPC: !isMevProtectionEnabled || !isMevProtectionFeatureEnabled,
        });

        const flow = stakeType === 'change-delegate' ? 'vote' : stakeType;

        if (sentTx.success) {
            const { txid } = sentTx.payload;

            if (cardanoPoolDelegation) {
                extra.services.analytics.report({
                    type: events.stakingCardanoPoolDelegationEvent.name,
                    payload: cardanoPoolDelegation,
                });
            }

            const bumpedPrevTxid = isRbfBumpFeeTransaction(precomposedTx)
                ? precomposedTx.prevTxid
                : undefined;

            dispatch(
                notifyEarnTransactionBroadcastThunk({
                    account,
                    device,
                    txid,
                    flow,
                    stage: bumpedPrevTxid ? 'sped-up' : 'pending',
                    prevTxid: bumpedPrevTxid,
                }),
            );

            if (isRbfBumpFeeTransaction(precomposedTx)) {
                // notification from the backend may be delayed.
                // modify affected transaction(s) in the reducer until the real account update occurs.
                // this will update transaction details (like time, fee etc.)
                dispatch(
                    replaceTransactionThunk({
                        precomposedTransaction: precomposedTx,
                        newTxid: txid,
                    }),
                );
            }

            if (isCardanoTx(account, precomposedTx)) {
                const base = { withdrawal: undefined, deposit: undefined };
                let cardanoSpecific: WalletAccountTransaction['cardanoSpecific'];

                switch (stakeType) {
                    case 'stake':
                        cardanoSpecific = { ...base, subtype: 'stake_registration' };
                        break;
                    case 'change-delegate':
                        cardanoSpecific = { ...base, subtype: 'governance_delegation' };
                        break;
                    case 'unstake':
                        cardanoSpecific = { ...base, subtype: 'stake_deregistration' };
                        break;
                    case 'claim':
                        cardanoSpecific = { ...base, subtype: 'withdrawal' };
                        break;
                }

                dispatch(
                    addFakePendingCardanoTxThunk({
                        precomposedTransaction: precomposedTx,
                        txid,
                        account,
                        cardanoSpecific,
                    }),
                );
            }

            if (account.networkType === 'solana') {
                dispatch(
                    addFakePendingSolanaStakeTxThunk({
                        precomposedTransaction: precomposedTx,
                        stakeType,
                        txid,
                        account,
                    }),
                );
            }

            // notification from the backend may be delayed.
            // modify affected account balance.
            // TODO: make it work with ETH accounts

            // there is no point in fetching account data right after tx submit
            //  as the account will update only after the tx is confirmed
            dispatch(syncAccountsWithBlockchainThunk(account.symbol));
        } else {
            dispatch(
                transactionsActions.transactionBroadcastStatus({
                    account,
                    flow,
                    status: 'error',
                    isRbf: isRbfBumpFeeTransaction(precomposedTx),
                }),
            );
            dispatch(
                notificationsActions.addToast({
                    type: 'sign-tx-error',
                    error: sentTx.error.message,
                }),
            );
        }

        return sentTx;
    };

export type SignTransactionThunkState = ModalRootState &
    DeviceRootState &
    EthereumGetCurrentNonceThunkState &
    MevProtectionRootState &
    ReplaceTransactionThunkState &
    StakeRootState &
    StakingRootState &
    SyncAccountsWithBlockchainThunkState &
    WalletSettingsRootState;

export type SignTransactionThunkDeps = PushTransactionThunkDeps & WithServices<QueryClientDep>;

export type SignTransactionThunkParams = {
    accountKey: AccountKey;
    formValues: StakeFormState;
    transactionInfo: PrecomposedTransactionFinal;
};

export const signTransactionThunk =
    ({ accountKey, formValues, transactionInfo }: SignTransactionThunkParams) =>
    async (
        dispatch: ThunkDispatch<SignTransactionThunkState, SignTransactionThunkDeps, UnknownAction>,
        getState: () => SignTransactionThunkState,
        extra: SignTransactionThunkDeps,
    ) => {
        const device = selectSelectedDevice(getState());
        const account = selectAccountByKey(getState(), accountKey);

        if (!device || !account) return;

        const enhancedTxInfo: PrecomposedTransactionFinal = {
            ...transactionInfo,
        };

        const originalForm = selectUserContextModalPayload(getState());
        const stakingForm = originalForm?.type === formValues.stakeType ? originalForm : undefined;
        const { votingDelegation } = selectStake(getState());

        // store formValues and transactionInfo in send reducer to be used by TransactionReviewModal
        dispatch(
            stakeActions.requestSignTransaction({
                formValues,
                transactionInfo: enhancedTxInfo,
                accountKey: account.key,
            }),
        );

        // TransactionReviewModal has 2 steps: signing and pushing
        // TrezorConnect emits UI_EVENTS.CLOSE_UI_WINDOW after the signing process
        // this action is blocked by preserveModal()
        dispatch(preserveModal());

        // signTransaction by Trezor
        let serializedTx: undefined | string | Err<SerializedError>;
        if (isSupportedEthStakingNetworkSymbol(account.symbol)) {
            serializedTx = await dispatch(
                stakeFormEthereumActions.signTransactionThunk({
                    account,
                    formValues,
                    transactionInfo: enhancedTxInfo,
                }),
            );
        }

        if (isSupportedSolStakingNetworkSymbol(account.symbol)) {
            serializedTx = await dispatch(
                stakeFormSolanaActions.signTransactionThunk({
                    account,
                    formValues,
                    transactionInfo: enhancedTxInfo,
                }),
            );
        }

        let cardanoPoolDelegation: StakingCardanoPoolDelegationPayload | undefined;
        if (isSupportedAdaStakingNetworkSymbol(account.symbol)) {
            const signResult = await dispatch(
                stakeFormCardanoActions.signTransactionThunk({
                    account,
                    formValues,
                    transactionInfo: enhancedTxInfo,
                }),
            );

            if (signResult && 'serializedTx' in signResult) {
                serializedTx = signResult.serializedTx;
                cardanoPoolDelegation = signResult.poolDelegation;
            } else {
                serializedTx = signResult;
            }
        }

        if (typeof serializedTx !== 'string') {
            if (serializedTx?.error?.message === 'tx-timeout') {
                return;
            }
            dispatch(stakeActions.requestSignTransaction());
            // close modal manually since UI_EVENTS.CLOSE_UI_WINDOW was blocked
            dispatch(closeModal());

            const { stakeType } = formValues;
            if (stakeType) {
                dispatch(openStakingModal(stakeType, account));
            }

            return;
        }

        // store serializedTx in reducer (TrezorBlockchain.pushTransaction params) to be used in TransactionReviewModal and pushTransaction method
        dispatch(
            stakeActions.requestPushTransaction({
                tx: serializedTx,
                symbol: account.symbol,
            }),
        );

        const signed = selectStake(getState()).serializedTx;
        const pushReviewedTransaction = async (reviewDecision?: Promise<boolean>) => {
            const readDialogOwner = () =>
                getCardanoDialogOwner(selectModal(getState()), stakingForm, device.path);
            const originalOwner = reviewDecision ? undefined : readDialogOwner();
            let restoreForm = false;
            try {
                if (selectStake(getState()).serializedTx !== signed) return;

                const result = await dispatch(
                    pushTransactionThunk(formValues.stakeType, cardanoPoolDelegation),
                );
                restoreForm = result?.success === false;

                if (
                    result?.success &&
                    votingDelegation?.accountKey === account.key &&
                    selectStake(getState()).votingDelegation === votingDelegation
                ) {
                    dispatch(stakeActions.clearAccountVotingDelegation());
                }

                return result;
            } finally {
                const ownsTransaction = selectStake(getState()).serializedTx === signed;
                if (ownsTransaction) {
                    dispatch(stakeActions.requestSignTransaction());
                    dispatch(stakeActions.requestPushTransaction());
                }

                const ownsModal = reviewDecision
                    ? selectIsTransactionReviewActive(getState(), reviewDecision)
                    : ownsTransaction &&
                      originalOwner !== undefined &&
                      readDialogOwner() === originalOwner;
                if (ownsModal) {
                    dispatch(closeModal());
                    if (restoreForm && ownsTransaction)
                        dispatch(openStakingModal(formValues.stakeType, account));
                }
            }
        };

        if (account.networkType === 'cardano') {
            extra.services.analytics.report({
                type: events.transactionCreatedEvent.name,
                payload: getTransactionCreatedEventPayload({
                    action: 'sent',
                    account,
                    precomposedForm: formValues,
                    tokens: '',
                    txType: 'stake',
                }),
            });

            return pushReviewedTransaction();
        }

        // Open a deferred modal and get the decision
        const reviewDecision = dispatch(
            openDeferredModal(
                { type: 'review-transaction' },
                {
                    devicePath: device.path,
                    cancelWith: false,
                    onDisconnect: () => dispatch(stakeActions.dispose()),
                },
            ),
        );
        if (await reviewDecision) return pushReviewedTransaction(reviewDecision);

        extra.services.analytics.report({
            type: events.transactionCancelEvent.name,
            payload: { txType: 'stake', networkSymbol: account.symbol, stage: 'review' },
        });
    };
