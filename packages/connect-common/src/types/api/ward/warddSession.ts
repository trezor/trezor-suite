import { type Static, Type } from '@trezor/schema-utils';

import { WardRelay } from './wardRelay';

/**
 * wardd for the length of one method call, for methods whose device flow reads WARD
 * (`wardDisplayAddress`, `wardDeleteEntry`, `signTransaction` with contact outputs).
 *
 * The method first syncs the device's session through wardd and then answers the device's pulls
 * from the same wardd connection, so the device reads from the WM's current head. `socket`,
 * `token` and the wallet (`wardId`, `evoluNode` or `proof_of_delegated_identity`) mean what they
 * mean for `wardRelay`.
 */
export const WarddSession = Type.Omit(WardRelay, ['op', 'rejoin', 'maxBatch']);
export type WarddSession = Static<typeof WarddSession>;
