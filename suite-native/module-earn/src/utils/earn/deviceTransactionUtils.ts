import { type TrezorDevice } from '@suite-common/suite-types';
import { type Account, AddressDisplayOptions } from '@suite-common/wallet-types';
import { getAccountIdentity } from '@suite-common/wallet-utils';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import TrezorConnect from '@trezor/connect';
import { asCoinSymbol } from '@trezor/connect-common';
import {
    type SignTransactionError,
    connectErrorToSignError,
} from '@trezor/network-module-suite-common-types';
import { type Result, err } from '@trezor/type-utils';

export type DeviceMismatchError = { error: 'device-mismatch'; message: string };

export type SignYieldTransactionError = SignTransactionError | DeviceMismatchError;

export const getDeviceMismatchError = (
    device: TrezorDevice | undefined,
    account: Pick<Account, 'deviceState'>,
): DeviceMismatchError | undefined => {
    const staticSessionId = device?.state?.staticSessionId;

    if (staticSessionId === account.deviceState || (!staticSessionId && !device?.connected)) {
        return undefined;
    }

    return {
        error: 'device-mismatch',
        message: 'Selected device does not hold the wallet of the account.',
    };
};

type SignYieldTransactionOnDeviceParams = {
    device: TrezorDevice;
    account: Account;
    transaction: Parameters<typeof TrezorConnect.ethereumSignTransaction>[0]['transaction'];
    addressDisplayType: AddressDisplayOptions;
};

/** Device-signing ceremony shared by the earn thunks (yield actions, claim, wrap/unwrap). */
export const signYieldTransactionOnDevice = async ({
    device,
    account,
    transaction,
    addressDisplayType,
}: SignYieldTransactionOnDeviceParams): Promise<
    Result<{ serializedTx: string }, SignYieldTransactionError>
> => {
    const deviceMismatchError = getDeviceMismatchError(device, account);

    if (deviceMismatchError) {
        return err(deviceMismatchError);
    }

    const response = await TrezorConnect.ethereumSignTransaction({
        device: {
            path: device.path,
            instance: device.instance,
            state: device.state,
            useEmptyPassphrase: device.useEmptyPassphrase,
        },
        path: account.path,
        transaction,
        chunkify: addressDisplayType === AddressDisplayOptions.CHUNKED,
    });

    return response.success ? response : err(connectErrorToSignError(response.error));
};

type PushYieldTransactionParams = {
    tx: string;
    account: Account;
    isMevProtectionEnabled: boolean;
};

export const pushYieldTransaction = ({
    tx,
    account,
    isMevProtectionEnabled,
}: PushYieldTransactionParams) =>
    TrezorBlockchain.pushTransaction({
        tx,
        coin: asCoinSymbol(account.symbol),
        identity: getAccountIdentity(account),
        disableAlternativeRPC: !isMevProtectionEnabled,
    });
