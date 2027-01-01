import type { TrezorDevice } from '@suite-common/suite-types';
import {
    getBootloaderVersion,
    getFirmwareRevision,
    getFirmwareVersion,
} from '@trezor/device-utils';

export const getDeviceFacts = (device?: TrezorDevice) => {
    if (!device) return undefined;
    const properties = device.thp?.properties;

    return {
        firmware: getFirmwareVersion(device),
        bootloader: getBootloaderVersion(device),
        revision: getFirmwareRevision(device),
        variant: device.firmwareType,
        model: device.features?.internal_model,
        vendor: device.features?.vendor,
        properties: properties && {
            internal_model: properties.internal_model,
            model_variant: properties.model_variant,
            protocol_version_major: properties.protocol_version_major,
            protocol_version_minor: properties.protocol_version_minor,
            pairing_methods: properties.pairing_methods,
        },
    };
};
export type DeviceFacts = NonNullable<ReturnType<typeof getDeviceFacts>>;
