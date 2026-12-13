import { type Static, Type } from '@trezor/schema-utils';

import { WardRelayParams } from './wardRelay';
import type { Params, Response } from '../../params';

export const WardRelayFlush = Type.Intersect([
    WardRelayParams,
    Type.Object({ maxBatch: Type.Optional(Type.Number()) }),
]);
export type WardRelayFlush = Static<typeof WardRelayFlush>;

export declare function wardRelayFlush(
    params: Params<WardRelayFlush>,
): Response<Record<string, unknown>>;
