import assert from 'node:assert';
import TrezorConnect from '@trezor/connect';

// type-check.ts never loads the .js, so a build whose default import is a module
// wrapper instead of the TrezorConnect instance would pass it.
assert.ok(TrezorConnect, 'TrezorConnect default export should be defined');
assert.strictEqual(
    typeof TrezorConnect.init,
    'function',
    'TrezorConnect.init should be a function',
);

console.log('@trezor/connect ESM runtime: OK (typeof =', typeof TrezorConnect, ')');
