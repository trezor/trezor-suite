import { getSynchronize } from '@trezor/utils';

/**
 * Runs the address answers of one wallet one after another, keyed by its `staticSessionId`: each
 * picks fresh addresses from what the one before left, and inbox messages are dispatched without
 * being awaited. A task must not wait for another one of the same wallet, or neither ever ends.
 */
export const runContactAddressIssuance = getSynchronize();
