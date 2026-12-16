import { type Dispatch, type UnknownAction } from '@reduxjs/toolkit';
import { type ThunkDispatch } from 'redux-thunk';

import {
    type DesktopAnalyticsDep,
    type StakingCardanoPoolDelegationPayload,
    events,
} from '@suite/analytics';
import {
    type ModalRootState,
    closeModal,
    openDeferredModal,
    openModal,
    preserveModal,
    selectIsTransactionReviewActive,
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
    isEarnSigningCancelled,
    isSupportedAdaStakingNetworkSymbol,
    isSupportedSolStakingNetworkSymbol,
    notifyEarnTransactionBroadcastThunk,
    recoverUnconfirmedSolanaPush,
    replaceTransactionThunk,
    selectAccountByKey,
    selectIsMevProtectionEnabled,
    selectStake,
    selectStakeAccount,
    selectStakePrecomposedForm,
    stakeActions,
    syncAccountsWithBlockchainThunk,
    transactionsActions,
} from '@suite-common/wallet-core';
import {
    type Account,
    type AccountKey,
    type ComposeActionContext,
    type StakeFormState,
    type StakeType,
} from '@suite-common/wallet-types';
import {
    isCardanoTx,
    isRbfBumpFeeTransaction,
    tryGetAccountIdentity,
} from '@suite-common/wallet-utils';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import TrezorConnect from '@trezor/connect';
import { asCoinSymbol } from '@trezor/connect-common';
import { isSupportedEthStakingNetworkSymbol } from '@trezor/network-ethereum-suite-common';
import {
    type PrecomposedTransactionFinal,
    type WalletAccountTransaction,
} from '@trezor/network-module-suite-common-types';
import { type WithServices } from '@trezor/redux-utils';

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
            return openModal({ type: stakeType, account });
    }
};

// this could be called at any time during signTransaction or pushTransaction process (from TransactionReviewModal)
type CancelSignTxThunkState = StakeRootState;

export const cancelSignTxThunk =
    (isSuccessTx?: boolean, account?: Account) =>
    (dispatch: Dispatch<UnknownAction>, getState: () => CancelSignTxThunkState) => {
        const { serializedTx } = selectStake(getState());
        const precomposedForm = selectStakePrecomposedForm(getState());
        dispatch(stakeActions.requestSignTransaction());
        dispatch(stakeActions.requestPushTransaction());
        // if transaction is not signed yet interrupt signing in TrezorConnect
        if (!serializedTx) {
            TrezorConnect.cancel({ reason: 'tx-cancelled' });

            return;
        }
        // otherwise just close modal and open stake modal
        dispatch(closeModal());

        const { stakeType } = precomposedForm ?? {};
        if (account && stakeType && !isSuccessTx) {
            dispatch(openStakingModal(stakeType, account));
        }
    };

type PushTransactionThunkState = DeviceRootState &
    MevProtectionRootState &
    ReplaceTransactionThunkState &
    StakeRootState &
    SyncAccountsWithBlockchainThunkState &
    WalletSettingsRootState;

type PushTransactionThunkDeps = WithServices<DesktopAnalyticsDep> &
    SyncAccountsWithBlockchainThunkDeps;

type PushTransactionThunkParams = {
    stakeType: StakeType;
    cardanoPoolDelegation?: StakingCardanoPoolDelegationPayload;
    // Of the signed transaction, which is built again on a newer blockhash than the reviewed one.
    solanaTxMeta?: PrecomposedTransactionFinal['solanaTxMeta'];
};

// private, called from signTransaction only
const pushTransactionThunk =
    ({ stakeType, cardanoPoolDelegation, solanaTxMeta }: PushTransactionThunkParams) =>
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

        const pushed = await TrezorBlockchain.pushTransaction({
            tx: serializedTx.tx,
            coin: asCoinSymbol(account.symbol),
            identity: tryGetAccountIdentity(account),
            disableAlternativeRPC: !isMevProtectionEnabled || !isMevProtectionFeatureEnabled,
        });
        const sentTx = await recoverUnconfirmedSolanaPush(pushed, serializedTx.tx);

        const flow = stakeType === 'change-delegate' ? 'vote' : stakeType;

        // close modal regardless result
        dispatch(closeModal());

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

                // The confirmed selection is spent by this transaction; keeping it would let it
                // reach the next plan composed for this account.
                dispatch(stakeActions.clearAccountVotingDelegation());
            }

            if (account.networkType === 'solana') {
                dispatch(
                    addFakePendingSolanaStakeTxThunk({
                        precomposedTransaction: {
                            ...precomposedTx,
                            solanaTxMeta: solanaTxMeta ?? precomposedTx.solanaTxMeta,
                        },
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
            dispatch(syncAccountsWithBlockchainThunk({ symbol: account.symbol }));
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
                    type: 'broadcast-tx-error',
                    error: sentTx.error.message,
                }),
            );
        }

        dispatch(cancelSignTxThunk(sentTx.success, account));

        // resolve sign process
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
        let signResult: string | { message: string; code?: string } | undefined;
        let cardanoPoolDelegation: StakingCardanoPoolDelegationPayload | undefined;
        let solanaTxMeta: PrecomposedTransactionFinal['solanaTxMeta'];
        try {
            if (isSupportedEthStakingNetworkSymbol(account.symbol)) {
                signResult = await dispatch(
                    stakeFormEthereumActions.signTransactionThunk({
                        account,
                        formValues,
                        transactionInfo: enhancedTxInfo,
                    }),
                );
            }

            if (isSupportedSolStakingNetworkSymbol(account.symbol)) {
                const solanaResult = await dispatch(
                    stakeFormSolanaActions.signTransactionThunk({
                        account,
                        formValues,
                        transactionInfo: enhancedTxInfo,
                    }),
                );

                if (solanaResult && 'serializedTx' in solanaResult) {
                    signResult = solanaResult.serializedTx;
                    ({ solanaTxMeta } = solanaResult);
                } else {
                    signResult = solanaResult;
                }
            }

            if (isSupportedAdaStakingNetworkSymbol(account.symbol)) {
                const cardanoResult = await dispatch(
                    stakeFormCardanoActions.signTransactionThunk({
                        account,
                        formValues,
                        transactionInfo: enhancedTxInfo,
                    }),
                );

                if (cardanoResult && 'serializedTx' in cardanoResult) {
                    signResult = cardanoResult.serializedTx;
                    cardanoPoolDelegation = cardanoResult.poolDelegation;
                } else {
                    signResult = cardanoResult;
                }
            }
        } catch {
            signResult = { message: 'TR_STAKE_TX_PREPARATION_FAILED' };
        }

        const signError = typeof signResult === 'string' ? undefined : signResult;
        if (signError && isEarnSigningCancelled(signError)) {
            extra.services.analytics.report({
                type: events.transactionCancelEvent.name,
                payload: { txType: 'stake', networkSymbol: account.symbol, stage: 'signing' },
            });
        }

        if (typeof signResult !== 'string') {
            if (signError?.message === 'tx-timeout') return;

            if (signError && signError.message !== 'tx-cancelled') {
                dispatch(
                    notificationsActions.addToast({
                        type: 'sign-tx-error',
                        error: signError.message,
                    }),
                );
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
                tx: signResult,
                symbol: account.symbol,
            }),
        );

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

            return dispatch(
                pushTransactionThunk({ stakeType: formValues.stakeType, cardanoPoolDelegation }),
            );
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
        if (await reviewDecision) {
            try {
                return await dispatch(
                    pushTransactionThunk({ stakeType: formValues.stakeType, solanaTxMeta }),
                );
            } finally {
                // A rejected transport or a wallet forgotten before push can leave this review open.
                if (selectIsTransactionReviewActive(getState(), reviewDecision)) {
                    dispatch(closeModal());
                }
            }
        }

        extra.services.analytics.report({
            type: events.transactionCancelEvent.name,
            payload: { txType: 'stake', networkSymbol: account.symbol, stage: 'review' },
        });
    };
