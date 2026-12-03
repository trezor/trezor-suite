import { withChecks, z } from '@trezor/zod';

/** The picked derivation path, narrowed to the network's path type; nothing picked is `required`. */
export const createPathSchema = <TValue extends string, TPath extends TValue>(
    isPath: (value: TValue) => value is TPath,
) =>
    withChecks(
        z.custom<TValue>(value => typeof value === 'string'),
        { required: isPath },
    );
