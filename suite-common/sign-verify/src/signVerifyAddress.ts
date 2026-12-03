import { withChecks, z } from '@trezor/zod';

import { isFilled } from './signVerifyValidation';

/** A typed address, narrowed to the network's address type by its validator. */
export const createAddressSchema = <TAddress extends string>(
    isAddress: (value: string) => value is TAddress,
) => withChecks(z.string(), { required: isFilled, invalidAddress: isAddress });
