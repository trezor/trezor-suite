import { G } from '@mobily/ts-belt';

import { type DeviceRootState, selectDeviceById, selectSelectedDevice } from '@suite-common/device';
import {
    DefinitionType,
    TokenManagementAction,
    tokenDefinitionsActions,
} from '@suite-common/token-definitions';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import {
    getConvertedOrDefaultFeeInfo,
    getStellarTrustlineMemo,
    isTestnet,
    tryGetAccountIdentity,
} from '@suite-common/wallet-utils';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import TrezorConnect from '@trezor/connect';
import { asCoinSymbol } from '@trezor/connect-common';
import stellar from '@trezor/network-stellar/runtime';
import { StellarAssetType } from '@trezor/protobuf/src/definitions';
import { createThunk } from '@trezor/redux-utils';
import { TRANSPORT_ERROR } from '@trezor/transport-common';

import { stellarContractTokensActions } from './stellarContractTokensSlice';
import { type AccountsRootState } from '../accounts/accountsReducer';
import { selectAccountByKey } from '../accounts/accountsSelectors';
import {
    type FetchAndUpdateAccountThunkDeps,
    type FetchAndUpdateAccountThunkState,
    fetchAndUpdateAccountThunk,
} from '../accounts/accountsThunks';
import { type FeesRootState, selectRawNetworkFeeInfo } from '../fees/feesReducer';
import { isSigningCancelled } from '../transactions/isSigningCancelled';

export interface TokenThunkPayload {
    account: Account;
    contractAddress: string;
    selectedFee: string;
    customFeePerUnit?: string;
    signingSignal?: AbortSignal;
}

type TokenThunkRejectValue = {
    error: 'sign-transaction-failed' | 'signing-cancelled' | 'device-disconnected';
    message: string;
};

const STELLAR_TOKEN_MODULE_PREFIX = '@common/wallet-core/stellar-token';

const manageTrustline = async <TRejected>(
    payload: TokenThunkPayload,
    operation: 'activate' | 'deactivate',
    getState: () => DeviceRootState & FeesRootState,
    rejectWithValue: (value: TokenThunkRejectValue) => TRejected,
) => {
    const { account, contractAddress, selectedFee, customFeePerUnit, signingSignal } = payload;
    const device = selectSelectedDevice(getState());
    const rawFeeInfo = selectRawNetworkFeeInfo(getState(), account.symbol);
    const rejectDisconnected = () =>
        rejectWithValue({ error: 'device-disconnected', message: 'Device disconnected' });
    if (G.isNullable(account) || !device || !rawFeeInfo) {
        return rejectWithValue({
            error: 'sign-transaction-failed',
            message: 'Invalid input data.',
        });
    }

    // A disconnect can reset navigation and select another device before Connect replies.
    const rejectCancelledSigning = () =>
        selectDeviceById(getState(), device.id)?.connected
            ? rejectWithValue({ error: 'signing-cancelled', message: 'tx-cancelled' })
            : rejectDisconnected();

    const feeInfo = getConvertedOrDefaultFeeInfo({
        networkType: account.networkType,
        feeInfo: rawFeeInfo,
    });

    let feePerUnit: string;
    if (selectedFee === 'custom' && customFeePerUnit) {
        feePerUnit = customFeePerUnit;
    } else {
        const feeLevel = feeInfo.levels.find(level => level.label === selectedFee);
        if (!feeLevel) {
            return rejectWithValue({
                error: 'sign-transaction-failed',
                message: 'Invalid input data.',
            });
        }
        feePerUnit = feeLevel.feePerUnit;
    }

    const contractAddressParts = contractAddress.split('-');
    // @ts-expect-error: indexing with noUncheckedIndexedAccess
    const [code, issuer]: [string, string] = contractAddressParts;

    const asset = {
        type: code.length <= 4 ? StellarAssetType.ALPHANUM4 : StellarAssetType.ALPHANUM12,
        code,
        issuer,
    };

    const { buildAddTrustlineTransaction, buildRemoveTrustlineTransaction } = await stellar();

    // Build the appropriate trustline transaction
    const misc = account.misc as { stellarSequence: string };
    const transactionBuilder =
        operation === 'activate' ? buildAddTrustlineTransaction : buildRemoveTrustlineTransaction;

    const testnet = isTestnet(account.symbol);
    const memo = await getStellarTrustlineMemo(contractAddress);
    if (signingSignal?.aborted) return rejectCancelledSigning();

    const transaction = transactionBuilder({
        descriptor: account.descriptor,
        sequence: misc.stellarSequence,
        fee: feePerUnit,
        asset,
        memo,
        isTestnet: testnet,
    });
    const xdrBase64 = transaction.toXdr();

    const callId = signingSignal ? crypto.randomUUID() : undefined;
    const cancelSigning = () => TrezorConnect.cancel({ callId, reason: 'tx-cancelled' });
    signingSignal?.addEventListener('abort', cancelSigning, { once: true });

    const response = await TrezorConnect.stellarSignTransaction({
        callId,
        device: {
            path: device.path,
            instance: device.instance,
            state: device.state,
            useEmptyPassphrase: device.useEmptyPassphrase,
        },
        path: account.path,
        xdrBase64,
        testnet,
    }).finally(() => signingSignal?.removeEventListener('abort', cancelSigning));

    if (
        !response.success &&
        (response.error.code === 'Device_Disconnected' ||
            response.error.message === TRANSPORT_ERROR.DEVICE_DISCONNECTED_DURING_ACTION)
    ) {
        return rejectDisconnected();
    }
    if (
        signingSignal &&
        (signingSignal.aborted || (!response.success && isSigningCancelled(response.error)))
    ) {
        return rejectCancelledSigning();
    }

    if (!response.success) {
        return rejectWithValue({
            error: 'sign-transaction-failed',
            message: response.error.message,
        });
    }

    const signature = Buffer.from(response.payload.signature, 'hex').toString('base64');
    transaction.addSignature(account.descriptor, signature);
    const serializedTx = transaction.toEnvelope().toXdr('hex');

    // Submit transaction to the network
    const pushResponse = await TrezorBlockchain.pushTransaction({
        tx: serializedTx,
        coin: asCoinSymbol(account.symbol),
        identity: tryGetAccountIdentity(account),
    });

    if (!pushResponse.success) {
        return rejectWithValue({
            error: 'sign-transaction-failed',
            message: pushResponse.error.message,
        });
    }
};

type ActivateStellarTokenThunkState = DeviceRootState & FeesRootState;

export const activateStellarTokenThunk = createThunk<
    void,
    TokenThunkPayload,
    {
        rejectValue: TokenThunkRejectValue;
        state: ActivateStellarTokenThunkState;
    }
>(
    `${STELLAR_TOKEN_MODULE_PREFIX}/activateStellarTokenThunk`,
    (payload, { getState, rejectWithValue }) =>
        manageTrustline(payload, 'activate', getState, rejectWithValue),
);

type DeactivateStellarTokenThunkState = DeviceRootState & FeesRootState;

export const deactivateStellarTokenThunk = createThunk<
    void,
    TokenThunkPayload,
    {
        rejectValue: TokenThunkRejectValue;
        state: DeactivateStellarTokenThunkState;
    }
>(
    `${STELLAR_TOKEN_MODULE_PREFIX}/deactivateStellarTokenThunk`,
    (payload, { getState, rejectWithValue }) =>
        manageTrustline(payload, 'deactivate', getState, rejectWithValue),
);

type StellarContractTokenThunkPayload = { accountKey: AccountKey; contract: string };

type AddStellarContractTokenThunkState = AccountsRootState & FetchAndUpdateAccountThunkState;

type AddStellarContractTokenThunkDeps = FetchAndUpdateAccountThunkDeps;

// A contract token has no trustline: the account reads whatever is on its watch list.
export const addStellarContractTokenThunk = createThunk<
    void,
    StellarContractTokenThunkPayload,
    { state: AddStellarContractTokenThunkState; extra: AddStellarContractTokenThunkDeps }
>(
    `${STELLAR_TOKEN_MODULE_PREFIX}/addStellarContractTokenThunk`,
    ({ accountKey, contract }, { dispatch, getState }) => {
        const account = selectAccountByKey(getState(), accountKey);
        if (!account) return;

        dispatch(stellarContractTokensActions.addContractToken({ accountKey, contract }));
        // Absent from the coin definitions, it would otherwise be filed as unverified.
        dispatch(
            tokenDefinitionsActions.setTokenStatus({
                symbol: account.symbol,
                contractAddress: contract,
                status: TokenManagementAction.SHOW,
                type: DefinitionType.COIN,
            }),
        );
        dispatch(fetchAndUpdateAccountThunk({ accountKey }));
    },
);

type RemoveStellarContractTokenThunkState = FetchAndUpdateAccountThunkState;

type RemoveStellarContractTokenThunkDeps = FetchAndUpdateAccountThunkDeps;

export const removeStellarContractTokenThunk = createThunk<
    void,
    StellarContractTokenThunkPayload,
    { state: RemoveStellarContractTokenThunkState; extra: RemoveStellarContractTokenThunkDeps }
>(
    `${STELLAR_TOKEN_MODULE_PREFIX}/removeStellarContractTokenThunk`,
    ({ accountKey, contract }, { dispatch }) => {
        dispatch(stellarContractTokensActions.removeContractToken({ accountKey, contract }));
        dispatch(fetchAndUpdateAccountThunk({ accountKey }));
    },
);
