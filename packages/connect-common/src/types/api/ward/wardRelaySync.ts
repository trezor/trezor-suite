import { type Static, Type } from '@trezor/schema-utils';

import { WardRelayParams } from './wardRelay';
import type { Params, Response } from '../../params';

export const WardRelaySync = Type.Intersect([
    WardRelayParams,
    Type.Object({ rejoin: Type.Optional(Type.Boolean()) }),
]);
export type WardRelaySync = Static<typeof WardRelaySync>;

export declare function wardRelaySync(
    params: Params<WardRelaySync>,
): Response<Record<string, unknown>>;
