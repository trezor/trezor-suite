import assert from 'node:assert';
import TrezorConnectWeb, { DEVICE_EVENT } from '@trezor/connect-web';

// type-check.ts never loads the .js, so a build whose default import is a module
// wrapper instead of the TrezorConnect instance would pass it.
assert.ok(TrezorConnectWeb, 'TrezorConnectWeb default export should be defined');
assert.strictEqual(
    typeof TrezorConnectWeb.init,
    'function',
    'TrezorConnectWeb.init should be a function',
);
assert.strictEqual(typeof DEVICE_EVENT, 'string', 'DEVICE_EVENT should be exported as string');

console.log('@trezor/connect-web ESM runtime: OK (DEVICE_EVENT =', DEVICE_EVENT, ')');
