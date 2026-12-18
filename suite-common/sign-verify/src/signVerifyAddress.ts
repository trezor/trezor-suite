import { String, createType, err, minLength, ok } from '@evolu/common';

/** A typed address, narrowed to the network's address type by its validator. */
export const createAddress = <TAddress extends string>(
    isAddress: (value: string) => value is TAddress,
) =>
    createType(
        'Address',
        minLength(1)(String),
        value => (isAddress(value) ? ok(value) : err({ type: 'Address' as const, value })),
        () => 'The address is not valid.',
    );
