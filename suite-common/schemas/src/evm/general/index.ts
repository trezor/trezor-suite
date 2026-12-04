import { String, type TypeError, createType, err, ok } from '@evolu/common';

export type EvmHexStringError = TypeError<'EvmHexString'>;

const isEvmHexString = (value: string): value is `0x${string}` => value.startsWith('0x');

export const EvmHexString = createType(
    'EvmHexString',
    String,
    value =>
        isEvmHexString(value) ? ok(value) : err<EvmHexStringError>({ type: 'EvmHexString' }),
    () => 'The value is not a 0x-prefixed hex string.',
);

export type EvmHexString = typeof EvmHexString.Output;
