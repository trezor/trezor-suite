import { narrowString } from '@trezor/zod';

import { requiredStringSchema, validationError } from './signVerifyValidation';

/** A typed address, narrowed to the network's address type by its validator. */
export const createAddressSchema = <TAddress extends string>(
    isAddress: (value: string) => value is TAddress,
) =>
    requiredStringSchema.pipe(
        narrowString<string, TAddress>(isAddress, validationError('invalidAddress')),
    );
