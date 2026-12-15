import type { MessagesSchema as PROTO } from '@trezor/protobuf';
import { type Static, Type } from '@trezor/schema-utils';

import { WarddSession } from './warddSession';
import type { Params, Response } from '../../params';

/**
 * Show an address on the device together with the label WARD holds for it in `app_id`, keyed by
 * the address itself. The label is resolved on the device: the host can neither supply it nor
 * hide the address by breaking the lookup.
 *
 * With `wardd`, the session is synced through wardd first and the device's pulls are answered from
 * it, so the device reads from the WM's current head. Without it, or when wardd fails, the device
 * shows its own copy with a note saying how current it is, or "Label unavailable." (FAIL-OPEN:
 * the address is shown either way).
 *
 * `subtitle` is shown only when no label resolves, so it must not carry a label of its own.
 */
export const WardDisplayAddress = Type.Object({
    address: Type.String(),
    app_id: Type.String(),
    title: Type.Optional(Type.String()),
    subtitle: Type.Optional(Type.String()),
    chunkify: Type.Optional(Type.Boolean()),
    case_sensitive: Type.Optional(Type.Boolean()),
    wardd: Type.Optional(WarddSession),
});
export type WardDisplayAddress = Static<typeof WardDisplayAddress>;

export declare function wardDisplayAddress(
    params: Params<WardDisplayAddress>,
): Response<PROTO.Success>;
