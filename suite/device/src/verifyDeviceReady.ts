import { type TrezorDevice } from '@suite-common/suite-types';

import { verifyDeviceSession } from './verifyDeviceSession';

export type DeviceSessionError = {
    code: string | undefined;
    message: string;
};

export const WALLET_MISMATCH_ERROR_CODE = 'Wallet_Mismatch';

const WALLET_MISMATCH_ERROR: DeviceSessionError = {
    code: WALLET_MISMATCH_ERROR_CODE,
    message: 'The selected wallet does not own the account',
};

const DEVICE_DISCONNECTED_ERROR: DeviceSessionError = {
    code: 'Device_Disconnected',
    message: 'Device disconnected',
};

export type DeviceReadiness =
    { status: 'ready' } | { status: 'cancelled' } | { status: 'failed'; error: DeviceSessionError };

export const isDeviceConnected = (device: TrezorDevice | undefined): device is TrezorDevice =>
    !!device?.connected && !!device.available;

type VerifyDeviceReadyParams = {
    /** The connected device the action signs on. */
    device: TrezorDevice;
    /** The wallet that owns the account, when the action is bound to one. */
    expectedWallet?: string;
    /** Read again once the prompts are answered, since the selection may change during them. */
    getSelectedDevice: () => TrezorDevice | undefined;
};

/**
 * Check of a connected device before an action that signs on it: the wallet is the expected one,
 * the device confirms its session, which asks for PIN and passphrase where needed, and the same
 * device and wallet are still selected afterwards.
 */
export const verifyDeviceReady = async ({
    device,
    expectedWallet,
    getSelectedDevice,
}: VerifyDeviceReadyParams): Promise<DeviceReadiness> => {
    const connectedWallet = device.state?.staticSessionId;

    if (expectedWallet && connectedWallet && connectedWallet !== expectedWallet) {
        return { status: 'failed', error: WALLET_MISMATCH_ERROR };
    }

    const session = await verifyDeviceSession(device);

    if (session.status === 'cancelled') return { status: 'cancelled' };

    if (session.status === 'failed') {
        return { status: 'failed', error: { code: session.code, message: session.message } };
    }

    const selected = getSelectedDevice();

    if (
        isDeviceConnected(selected) &&
        selected.state?.staticSessionId !== (expectedWallet ?? connectedWallet)
    ) {
        return { status: 'failed', error: WALLET_MISMATCH_ERROR };
    }

    if (
        !isDeviceConnected(selected) ||
        selected.path !== device.path ||
        selected.instance !== device.instance
    ) {
        return { status: 'failed', error: DEVICE_DISCONNECTED_ERROR };
    }

    return { status: 'ready' };
};
