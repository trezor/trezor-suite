import { type Static } from '@trezor/schema-utils';

import { WardRelayParams } from './wardRelay';

/**
 * wardd for the length of one method call, for methods whose device flow reads WARD
 * (`wardDisplayAddress`, `wardDeleteEntry`, `signTransaction` with contact outputs).
 *
 * The method first syncs the device's session through wardd and then answers the device's pulls
 * from the same wardd connection, so the device reads from the WM's current head. The params are
 * those of the `wardRelay*` methods.
 */
export const WarddSession = WardRelayParams;
export type WarddSession = Static<typeof WarddSession>;
