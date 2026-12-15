import { type UnknownAction } from '@reduxjs/toolkit';
import { type ThunkDispatch } from 'redux-thunk';

import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import {
    type BlockchainRootState,
    type FetchAndUpdateAccountThunkDeps,
    type FetchAndUpdateAccountThunkState,
    type WalletSettingsRootState,
    applySolanaStakingSignature,
    composeSolanaStakingTransaction,
    fetchAndUpdateAccountThunk,
    getSolanaStakingUserAgent,
    hasSolanaStakingBalanceChangedError,
    isSolanaStakingBalanceChangedErrorCode,
    isSupportedSolStakingNetworkSymbol,
    prepareSolanaStakeTxData,
    selectAddressDisplayType,
    selectBlockchainUrlBySymbol,
} from '@suite-common/wallet-core';
import {
    type Account,
    AddressDisplayOptions,
    type ComposeActionContext,
    type StakeFormState,
} from '@suite-common/wallet-types';
import TrezorConnect from '@trezor/connect';
import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { type Dispatch as AppDispatch } from '@trezor/redux-utils';

export type ComposeTransactionThunkState = BlockchainRootState & FetchAndUpdateAccountThunkState;

export type ComposeTransactionThunkDeps = FetchAndUpdateAccountThunkDeps;

export const composeTransactionThunk =
    (formValues: StakeFormState, formState: ComposeActionContext) =>
    async (
        dispatch: ThunkDispatch<
            ComposeTransactionThunkState,
            ComposeTransactionThunkDeps,
            UnknownAction
        >,
        getState: () => ComposeTransactionThunkState,
    ) => {
        const { account } = formState;
        if (account.networkType !== 'solana') return;

        const blockchainUrl = selectBlockchainUrlBySymbol(getState(), account.symbol);
        if (!blockchainUrl) return;

        const composedLevels = await composeSolanaStakingTransaction({
            formValues,
            composeContext: formState,
            blockchainUrl,
            userAgent: getSolanaStakingUserAgent(),
        });

        if (hasSolanaStakingBalanceChangedError(composedLevels)) {
            await dispatch(
                fetchAndUpdateAccountThunk({ accountKey: account.key, forceFullRefresh: true }),
            );
        }

        return composedLevels;
    };

type SignTransactionThunkState = BlockchainRootState &
    DeviceRootState &
    WalletSettingsRootState &
    FetchAndUpdateAccountThunkState;

type SignTransactionThunkParams = {
    account: Account;
    formValues: StakeFormState;
    transactionInfo: PrecomposedTransactionFinal;
    deviceKey: DeviceKey | undefined;
};

export const signTransactionThunk =
    ({ account, formValues, transactionInfo, deviceKey }: SignTransactionThunkParams) =>
    async (dispatch: AppDispatch, getState: () => SignTransactionThunkState) => {
        const device = selectDeviceByKey(getState(), deviceKey);
        if (!device || transactionInfo?.type !== 'final') {
            return;
        }

        if (
            account.networkType !== 'solana' ||
            !isSupportedSolStakingNetworkSymbol(account.symbol)
        ) {
            return;
        }

        const blockchainUrl = selectBlockchainUrlBySymbol(getState(), account.symbol);
        if (!blockchainUrl) {
            return { message: `Blockchain backend URL not found for ${account.symbol}.` };
        }

        const addressDisplayType = selectAddressDisplayType(getState());

        const txData = await prepareSolanaStakeTxData({
            from: account.descriptor,
            symbol: account.symbol,
            amount: formValues.outputs[0]?.amount ?? '0',
            stakeType: formValues.stakeType,
            blockchainUrl,
            userAgent: getSolanaStakingUserAgent(),
            estimatedFee: {
                feePerTx: transactionInfo.fee,
                feeLimit: transactionInfo.feeLimit,
                feePerUnit: transactionInfo.feePerByte ?? '',
            },
        });

        if (!txData) {
            return { message: 'Unknown stake action' };
        }

        if (!txData.success) {
            if (isSolanaStakingBalanceChangedErrorCode(txData.errorCode)) {
                await dispatch(
                    fetchAndUpdateAccountThunk({ accountKey: account.key, forceFullRefresh: true }),
                );
            }

            return { message: txData.errorMessage };
        }

        const signedTx = await TrezorConnect.solanaSignTransaction({
            device: {
                path: device.path,
                instance: device.instance,
                state: device.state,
                useEmptyPassphrase: device.useEmptyPassphrase,
            },
            path: account.path,
            serializedTx: txData.txShim.serializeMessage(),
            chunkify: addressDisplayType === AddressDisplayOptions.CHUNKED,
        });

        if (!signedTx.success) return signedTx.error;

        return applySolanaStakingSignature({
            txShim: txData.txShim,
            descriptor: account.descriptor,
            signature: signedTx.payload.signature,
        });
    };
