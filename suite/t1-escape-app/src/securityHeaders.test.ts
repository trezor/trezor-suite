import {
    BLOCKBOOK_ORIGINS,
    BRIDGE_ORIGIN,
    CONTENT_SECURITY_POLICY,
    PRODUCTION_SECURITY_HEADERS,
    SUITE_DEEPLINK_SCHEME,
} from '../securityHeaders';
import { BLOCKBOOK_URLS } from './bitcoin/bitcoinNetwork';
import { HID_BRIDGE_DEEPLINK, HID_BRIDGE_PORT } from './device/hidBridge';
import { ETHEREUM_BLOCKBOOK_URLS } from './ethereum/ethereumChain';

describe('production security headers', () => {
    it('allows connections to exactly the blockbook hosts the app uses', () => {
        // The blockbook client turns its https URLs into WebSocket URLs on the same host.
        expect(BLOCKBOOK_ORIGINS).toEqual(
            [...BLOCKBOOK_URLS, ...ETHEREUM_BLOCKBOOK_URLS].map(url => url.replace(/^http/, 'ws')),
        );
    });

    it('allows connections to the bridge and blockbook and to nothing else', () => {
        expect(CONTENT_SECURITY_POLICY).toContain(
            `connect-src ${BRIDGE_ORIGIN} wss://btc.trezor.io wss://eth.trezor.io wss://etc.trezor.io;`,
        );
    });

    it('allows the HID bridge and the link that starts it', () => {
        expect(BRIDGE_ORIGIN).toBe(`http://127.0.0.1:${HID_BRIDGE_PORT}`);
        expect(new URL(HID_BRIDGE_DEEPLINK).protocol).toBe(SUITE_DEEPLINK_SCHEME);
        expect(CONTENT_SECURITY_POLICY).toContain(`frame-src ${SUITE_DEEPLINK_SCHEME};`);
    });

    it('loads scripts from the own origin only and cannot be framed', () => {
        expect(CONTENT_SECURITY_POLICY.split('; ')).toEqual(
            expect.arrayContaining([
                "default-src 'self'",
                "script-src 'self'",
                "worker-src 'self'",
                "object-src 'none'",
                "frame-ancestors 'none'",
            ]),
        );
    });

    it('keeps WebUSB and WebHID switched off', () => {
        expect(PRODUCTION_SECURITY_HEADERS['Permissions-Policy']).toBe(
            'local-network-access=(self), usb=(), hid=()',
        );
    });
});
