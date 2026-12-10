/**
 * Performs device setup and generates a new seed.
 */

import { MessagesSchema as PROTO } from '@trezor/protobuf';
import type { Static } from '@trezor/schema-utils';
import { Type } from '@trezor/schema-utils';

import type { Params, Response } from '../../params';

export type ResetDevice = Static<typeof ResetDevice>;
export const ResetDevice = Type.Composite([
    PROTO.ResetDevice,
    Type.Object({
        // Run the entropy check with exactly one iteration instead of a random number of them.
        entropyCheckSingleIteration: Type.Optional(Type.Boolean()),
    }),
]);

export declare function resetDevice(params: Params<ResetDevice>): Response<PROTO.Success>;
