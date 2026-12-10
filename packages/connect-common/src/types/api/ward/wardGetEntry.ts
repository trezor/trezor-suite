import type { MessagesSchema as PROTO } from '@trezor/protobuf';

import type { Params, Response } from '../../params';

/**
 * Ask the device to SHOW the WARD entry for (app_id, identifier).
 *
 * `identifier` is hex-encoded bytes, as every protobuf `bytes` field is here.
 *
 * THE VALUE IS NOT RETURNED, and the ack says as much: `Success` and nothing else. The device
 * displays what it read and keeps it -- handing a verified value back to the calling application
 * is a different security model, and it collides with unattended use, since every read costs a
 * confirmation. So this is a request to show a person something, not a way to obtain it.
 *
 * `pin: true` also keeps the proved copy on the device, on a held confirmation, so it reads offline
 * later (`wardQueueGetEntry`). The answer is still `Success`.
 *
 * ONLINE ONLY, and the device refuses without a synced session rather than falling back to its own
 * copy: a host that could turn a failed pull into a local read could choose which of the two the
 * user sees. Reading what the device holds is a separate call -- `wardQueueGetEntry`.
 *
 * THE PULL IS NOT THIS CALLER'S BUSINESS. It comes back to this host as a `WardEntryRequest`,
 * answered from the registered `wardProvider`; the caller passes nothing for it.
 */
export declare function wardGetEntry(params: Params<PROTO.WardGetEntry>): Response<PROTO.Success>;
