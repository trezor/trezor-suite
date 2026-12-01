import assert from 'node:assert';

// connect-webextension calls initProxyChannel() at module top-level, which
// touches chrome.runtime.onConnect.addListener. Stub the entire chrome
// global with a recursive proxy so the module can load under plain Node
// without a browser environment.
const chromeStub = new Proxy(function () {}, {
    get() {
        return chromeStub;
    },
    apply() {
        return chromeStub;
    },
    construct() {
        return chromeStub;
    },
});
globalThis.chrome = chromeStub;

// Dynamic import so the chrome stub above is in place before the module's
// top-level initProxyChannel() runs (static imports are hoisted past the
// stub assignment).
const TrezorConnectWebextModule = await import('@trezor/connect-webextension');

// type-check.ts never loads the .js, so a build whose default import is a module
// wrapper instead of the TrezorConnect instance would pass it.
const TrezorConnectWebext = TrezorConnectWebextModule.default;
assert.ok(TrezorConnectWebext, 'TrezorConnectWebext default export should be defined');
assert.strictEqual(
    typeof TrezorConnectWebext.init,
    'function',
    'TrezorConnectWebext.init should be a function',
);

console.log(
    '@trezor/connect-webextension ESM runtime: OK (typeof =',
    typeof TrezorConnectWebext,
    ')',
);
