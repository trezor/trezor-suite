import assert from 'node:assert';
import TrezorConnectMobile, { DEVICE_EVENT, TrezorConnectDeeplink } from '@trezor/connect-mobile';

// type-check.ts never loads the .js, so a build whose default import is a module
// wrapper instead of the TrezorConnect instance would pass it.
assert.ok(TrezorConnectMobile, 'TrezorConnectMobile default export should be defined');
assert.strictEqual(
    typeof TrezorConnectMobile.init,
    'function',
    'TrezorConnectMobile.init should be a function',
);
assert.strictEqual(typeof DEVICE_EVENT, 'string', 'DEVICE_EVENT should be exported as string');
assert.strictEqual(
    typeof TrezorConnectDeeplink,
    'function',
    'TrezorConnectDeeplink class should be exported',
);

console.log('@trezor/connect-mobile ESM runtime: OK (DEVICE_EVENT =', DEVICE_EVENT, ')');
