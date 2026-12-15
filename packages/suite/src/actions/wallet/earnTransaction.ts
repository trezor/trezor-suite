import { type Dispatch, type ThunkDispatch, type UnknownAction } from '@reduxjs/toolkit';

import { WALLET_MISMATCH_ERROR_CODE } from '@suite/device';
import {
    type ModalRootState,
    closeModal,
    openDeferredModal,
    preserveModal,
    selectIsTransactionReviewActive,
} from '@suite/modal';
import {
    type DeviceRootState,
    selectDeviceByKey,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import {
    type BuildEarnTransactionReviewParams,
    type StablecoinYieldTxSimulationParams,
    buildEarnTransactionReview,
} from '@suite-common/earn-stablecoin';
import { type MessageSystemRootState } from '@suite-common/message-system';
import { selectIsMevProtectionFeatureEnabled } from '@suite-common/mev';
import { type TrezorDevice } from '@suite-common/suite-types';
import {
    type SynchronizeSentTransactionThunkDeps,
    type SynchronizeSentTransactionThunkState,
    type WalletSettingsRootState,
    type YieldRootState,
    isEarnSigningCancelled,
    selectAddressDisplayType,
    selectIsMevProtectionEnabled,
    selectYieldTxReview,
    synchronizeSentTransactionThunk,
    yieldActions,
} from '@suite-common/wallet-core';
import {
    type Account,
    AddressDisplayOptions,
    type EvmSelectedFee,
    type FeeLevelLabel,
    type FormState,
    type FormStateTxType,
    type YieldClaimReward,
} from '@suite-common/wallet-types';
import { getAccountIdentity } from '@suite-common/wallet-utils';
import { TrezorBlockchain, normalizeBlockchainError } from '@trezor/blockchain-core';
import TrezorConnect from '@trezor/connect';
import { ERRORS, type EthereumSignTransaction, asCoinSymbol } from '@trezor/connect-common';
import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { err } from '@trezor/type-utils';

export const PUSH_TRANSACTION_FAILED_CAUSE = 'PushTransactionFailed';

export const isEarnBroadcastError = (error: unknown) =>
    error instanceof Error && error.cause === PUSH_TRANSACTION_FAILED_CAUSE;

const getEarnSigningDevice = (
    device: TrezorDevice | undefined,
    owner: TrezorDevice | undefined,
    account: Pick<Account, 'deviceState'>,
) => {
    if (
        device?.connected &&
        device.available &&
        device.state?.staticSessionId !== account.deviceState
    ) {
        throw new Error('Wallet mismatch', { cause: WALLET_MISMATCH_ERROR_CODE });
    }

    if (
        !owner?.path ||
        !device?.connected ||
        !device.available ||
        device.path !== owner.path ||
        device.instance !== owner.instance ||
        !device.state?.staticSessionId ||
        device.state.staticSessionId !== owner.state?.staticSessionId
    ) {
        throw new Error(ERRORS.ERROR_CODES.Device_Disconnected, { cause: 'Device_Disconnected' });
    }

    return { device, devicePath: owner.path };
};

type OpenEarnTransactionSimulationThunkState = DeviceRootState;

export const openEarnTransactionSimulationThunk =
    (
        data: StablecoinYieldTxSimulationParams & { account: Pick<Account, 'deviceState'> },
        owner: TrezorDevice | undefined,
    ) =>
    async (
        dispatch: ThunkDispatch<OpenEarnTransactionSimulationThunkState, unknown, UnknownAction>,
        getState: () => OpenEarnTransactionSimulationThunkState,
    ) => {
        const { devicePath } = getEarnSigningDevice(
            selectDeviceByKey(getState(), selectSelectedDeviceKey(getState())),
            owner,
            data.account,
        );

        return await dispatch(
            openDeferredModal(
                { type: 'earn-tx-simulation', data },
                { devicePath, cancelWith: { value: false } },
            ),
        );
    };

type BroadcastEarnTransactionState = ModalRootState &
    MessageSystemRootState &
    WalletSettingsRootState;

type BroadcastEarnTransactionParams = {
    account: Account;
    serializedTx: string;
    reviewDecision: Promise<boolean>;
};

const broadcastEarnTransaction = async (
    { account, serializedTx, reviewDecision }: BroadcastEarnTransactionParams,
    dispatch: Dispatch,
    getState: () => BroadcastEarnTransactionState,
) => {
    try {
        const isMevProtectionEnabled = selectIsMevProtectionEnabled(getState());
        const isMevProtectionFeatureEnabled = selectIsMevProtectionFeatureEnabled(getState());

        return await TrezorBlockchain.pushTransaction({
            tx: serializedTx,
            coin: asCoinSymbol(account.symbol),
            identity: getAccountIdentity(account),
            disableAlternativeRPC: !isMevProtectionEnabled || !isMevProtectionFeatureEnabled,
        });
    } catch (error) {
        return err(normalizeBlockchainError(error));
    } finally {
        if (selectIsTransactionReviewActive(getState(), reviewDecision)) {
            dispatch(closeModal());
        }
    }
};

export type SendEarnTransactionState = DeviceRootState &
    YieldRootState &
    SynchronizeSentTransactionThunkState &
    BroadcastEarnTransactionState;
export type SendEarnTransactionDeps = SynchronizeSentTransactionThunkDeps;
type SendEarnTransactionDispatch = ThunkDispatch<
    SendEarnTransactionState,
    SendEarnTransactionDeps,
    UnknownAction
>;

type SendEarnTransactionResult =
    | { status: 'sent'; txid: string; fee: string; nonce: number }
    | { status: 'cancelled'; stage: 'signing' | 'review' };

type EarnTransactionReview = {
    transactionForSigning: EthereumSignTransaction['transaction'];
    formState: FormState;
    precomposedTransaction: PrecomposedTransactionFinal;
    availableRewards?: YieldClaimReward[];
};

type EarnSimulationFeeSelection = {
    selectedFee: EvmSelectedFee | null;
    selectedFeeLevel: FeeLevelLabel;
};

type EarnTransactionReviewInput =
    | (Pick<BuildEarnTransactionReviewParams, 'unsignedTransaction' | 'amount' | 'token'> & {
          prepareReview?: never;
      })
    | {
          unsignedTransaction?: never;
          amount?: never;
          token?: never;
          prepareReview: (feeSelection: EarnSimulationFeeSelection) => EarnTransactionReview;
      };

type SendEarnTransactionParams = EarnTransactionReviewInput & {
    account: Account;
    device: TrezorDevice | undefined;
    txType: FormStateTxType;
    simulation: EarnSimulationFeeSelection & { resolve: () => void };
    dispatch: SendEarnTransactionDispatch;
    getState: () => SendEarnTransactionState;
};

export const sendEarnTransaction = async (
    params: SendEarnTransactionParams,
): Promise<SendEarnTransactionResult> => {
    const { account, device: owner, txType, simulation, dispatch, getState } = params;

    try {
        const { device, devicePath } = getEarnSigningDevice(
            selectDeviceByKey(getState(), selectSelectedDeviceKey(getState())),
            owner,
            account,
        );
        const addressDisplayType = selectAddressDisplayType(getState());

        if (account.networkType !== 'ethereum') {
            throw new Error('Contract signing requires an EVM account.');
        }

        const review: EarnTransactionReview = params.prepareReview
            ? params.prepareReview(simulation)
            : buildEarnTransactionReview({
                  unsignedTransaction: params.unsignedTransaction,
                  selectedFee: simulation.selectedFee,
                  selectedFeeLevel: simulation.selectedFeeLevel,
                  amount: params.amount,
                  token: params.token,
                  symbol: account.symbol,
              });
        const { transactionForSigning, formState, precomposedTransaction, availableRewards } =
            review;
        const ethereumNonce = BigInt(transactionForSigning.nonce).toString();
        const precomposedForm = { ...formState, ethereumNonce, txType };

        dispatch(
            yieldActions.storePrecomposedTransaction({
                precomposedTx: precomposedTransaction,
                precomposedForm,
                availableRewards,
                accountKey: account.key,
            }),
        );

        try {
            dispatch(preserveModal());

            const signingResponse = await TrezorConnect.ethereumSignTransaction({
                device: {
                    path: devicePath,
                    instance: device.instance,
                    state: device.state,
                    useEmptyPassphrase: device.useEmptyPassphrase,
                },
                path: account.path,
                transaction: transactionForSigning,
                chunkify: addressDisplayType === AddressDisplayOptions.CHUNKED,
            });

            if (!signingResponse.success) {
                dispatch(closeModal());

                if (isEarnSigningCancelled(signingResponse.error)) {
                    return { status: 'cancelled', stage: 'signing' };
                }

                const { code, message } = signingResponse.error;
                throw new Error(`${code}: ${message}`, { cause: code });
            }

            const { serializedTx } = signingResponse.payload;
            dispatch(
                yieldActions.storeSignedTransaction({
                    serializedTx: { tx: serializedTx, symbol: account.symbol },
                }),
            );

            const reviewDecision = dispatch(
                openDeferredModal(
                    { type: 'review-transaction' },
                    { devicePath, cancelWith: false },
                ),
            );

            if (!(await reviewDecision)) {
                return { status: 'cancelled', stage: 'review' };
            }

            const pushResponse = await broadcastEarnTransaction(
                { account, serializedTx, reviewDecision },
                dispatch,
                getState,
            );

            if (!pushResponse.success) {
                throw new Error(pushResponse.error.message, {
                    cause: PUSH_TRANSACTION_FAILED_CAUSE,
                });
            }

            const { txid } = pushResponse.payload;
            dispatch(
                synchronizeSentTransactionThunk({
                    selectedAccount: account,
                    precomposedTransaction,
                    precomposedForm,
                    txid,
                    ethereumNonce,
                }),
            );

            return {
                status: 'sent',
                txid,
                fee: precomposedTransaction.fee,
                nonce: Number(ethereumNonce),
            };
        } finally {
            // A broadcast can outlive its modal while the next transaction starts its review.
            if (selectYieldTxReview(getState()).precomposedForm === precomposedForm) {
                dispatch(yieldActions.discardTransaction());
            }
        }
    } finally {
        simulation.resolve();
    }
};
