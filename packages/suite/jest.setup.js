require('@testing-library/jest-dom');
const { TextEncoder, TextDecoder } = require('util');

// Polyfill crypto.randomUUID for jsdom test environment
if (!globalThis.crypto?.randomUUID) {
    const { randomUUID } = require('crypto');
    globalThis.crypto.randomUUID = randomUUID;
}

// jsdom exposes no SubtleCrypto; the Solana runtime hashes stake account seeds with it.
if (!globalThis.crypto?.subtle) {
    const { webcrypto } = require('crypto');
    Object.defineProperty(globalThis.crypto, 'subtle', { value: webcrypto.subtle });
}

Object.assign(global, { TextDecoder, TextEncoder });

// Fixes issues with Buffer instanceof Uint8Array checks relevant for Solana tests.
// See: https://github.com/solana-labs/solana-pay/issues/106#issuecomment-1713217913
const originalHasInstance = Uint8Array[Symbol.hasInstance];
Object.defineProperty(Uint8Array, Symbol.hasInstance, {
    value(potentialInstance) {
        return (
            originalHasInstance.call(this, potentialInstance) || Buffer.isBuffer(potentialInstance)
        );
    },
});

// Todo: once we are on ESM this should not be needed + the WASM import will needs to be solved in jest
jest.mock('@evolu/web', () => ({ evoluWebDeps: {} }));

Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: jest.fn().mockImplementation(query => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: jest.fn(), // Deprecated
        removeListener: jest.fn(), // Deprecated
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
    })),
});

// jsdom parses `<style>` text with cssom, which predates most modern CSS: every rule it cannot
// parse (styled-components injects them on render) is reported as a `jsdomError` with the whole
// render stack attached. No test can act on it, so drop those reports and keep the other ones.
const virtualConsole = window._virtualConsole;
if (virtualConsole) {
    virtualConsole.removeAllListeners('jsdomError');
    virtualConsole.on('jsdomError', error => {
        if (error?.type !== 'css parsing') {
            console.error(error);
        }
    });
}

// jsdom implements no IntersectionObserver, while components that watch the edges of their own
// scrollable content — the scroll shadows of `useScrollShadow` — construct one as they mount.
if (!globalThis.IntersectionObserver) {
    globalThis.IntersectionObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
        takeRecords() {
            return [];
        }
    };
}
