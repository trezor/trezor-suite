import { narrowString } from '@trezor/zod';

import { validationError } from './signVerifyValidation';

/** The picked derivation path, narrowed to the network's path type; nothing picked is `required`. */
export const createPathSchema = <TValue extends string, TPath extends TValue>(
    isPath: (value: TValue) => value is TPath,
) => narrowString<TValue, TPath>(isPath, validationError('required'));
