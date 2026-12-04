import type { TrezorDevice, TrezorDeviceWithState } from '@suite-common/suite-types';
import { type Device } from '@trezor/connect';
import {
    type StaticSessionId,
    isStaticSessionId,
    parseStaticSessionId,
} from '@trezor/device-utils';
import { countBytesInString } from '@trezor/utils';

import { PASSPHRASE_MAX_LENGTH } from './deviceConstants';

type ShouldDeviceBeRememberedParams = {
    device: TrezorDevice | Device;
    isAutoEjectEnabled?: boolean;
};

export const shouldDeviceBeRemembered = ({
    device,
    isAutoEjectEnabled = false,
}: ShouldDeviceBeRememberedParams) => {
    if (device.mode !== 'normal') return false;

    if (device.type !== 'acquired') return false;

    return !isAutoEjectEnabled;
};

export const isApprovalFlowSupported = (device: TrezorDevice | undefined) =>
    !device?.unavailableCapabilities?.['evmApproval'];

export const isEvmClearSigningSupported = (device: TrezorDevice | undefined) =>
    !device?.unavailableCapabilities?.['evmClearSigning'];

// The instance is ignored, the same wallet can be referenced through a different one after a reconnect.
export const isSameWallet = (first: StaticSessionId, second: string) => {
    if (!isStaticSessionId(second)) return false;

    const firstParts = parseStaticSessionId(first);
    const secondParts = parseStaticSessionId(second);

    return (
        firstParts.walletDescriptor === secondParts.walletDescriptor &&
        firstParts.deviceId === secondParts.deviceId
    );
};

export const isStaticSessionIdOfDevice = (
    staticSessionId: string,
    deviceId: string,
): staticSessionId is StaticSessionId =>
    isStaticSessionId(staticSessionId) &&
    parseStaticSessionId(staticSessionId).deviceId === deviceId;

export const isTrezorDeviceWithState = (
    device: TrezorDevice | undefined,
): device is TrezorDeviceWithState =>
    device !== undefined && device.id !== null && device.state?.staticSessionId !== undefined;

export const getPassphraseMaxLength = (device: TrezorDevice | undefined) =>
    device?.features?.max_passphrase_len ?? PASSPHRASE_MAX_LENGTH;

export const getIsPassphraseTooLong = (passphrase: string, passphraseMaxLength: number) =>
    countBytesInString(passphrase) > passphraseMaxLength;
