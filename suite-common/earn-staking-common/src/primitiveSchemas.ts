import { Number, String, createType, err, ok } from '@evolu/common';

import type { NetworkSymbol as NetworkSymbolValue } from '@trezor/network-module-types';

export const NETWORK_SYMBOL_PATTERN = /^[^:\s]+$/;

const isNetworkSymbol = (value: string): value is NetworkSymbolValue =>
    NETWORK_SYMBOL_PATTERN.test(value);

export const NetworkSymbol = createType(
    'NetworkSymbol',
    String,
    value =>
        isNetworkSymbol(value) ? ok(value) : err({ type: 'NetworkSymbol' as const, value }),
    () => 'The value is not a network symbol.',
);

export type NetworkSymbol = typeof NetworkSymbol.Output;

// Unlike Evolu's branded NonEmptyString or NonNegativeInt, these keep the plain Output that
// adapters build from chain data.

export const NonEmptyString = createType(
    'NonEmptyString',
    String,
    value => (value !== '' ? ok(value) : err({ type: 'NonEmptyString' as const, value })),
    () => 'The value is empty.',
);

export const NonNegativeNumber = createType(
    'NonNegativeNumber',
    Number,
    value => (value >= 0 ? ok(value) : err({ type: 'NonNegativeNumber' as const, value })),
    () => 'The value is negative.',
);

export const NonNegativeInteger = createType(
    'NonNegativeInteger',
    NonNegativeNumber,
    value =>
        globalThis.Number.isInteger(value)
            ? ok(value)
            : err({ type: 'NonNegativeInteger' as const, value }),
    () => 'The value is not an integer.',
);

export const Timestamp = NonNegativeInteger;

export const FIRMWARE_VERSION_PATTERN = /^\d+\.\d+\.\d+$/;

export const FirmwareVersion = createType(
    'FirmwareVersion',
    String,
    value =>
        FIRMWARE_VERSION_PATTERN.test(value)
            ? ok(value)
            : err({ type: 'FirmwareVersion' as const, value }),
    () => 'The value is not a firmware version as major.minor.patch.',
);

export type FirmwareVersion = typeof FirmwareVersion.Output;
