import { publicKey } from '@trezor/env-utils/src/jws';

import type * as JwsModule from './jws';
import { verifyJws } from './jws';
import { verifyJwsWithKey as verifyOnWeb } from './verifyJwsWithKey';
import { verifyJwsWithKey as verifyOnNative } from './verifyJwsWithKey.native';

// Signed by the message-system dev private key, payload: {"version":1,"timestamp":"2021-03-03T03:48:16+00:00","sequence":1,"actions":[]}
const validJws =
    'eyJhbGciOiJFUzI1NiJ9.ewogICAgInZlcnNpb24iOiAxLAogICAgInRpbWVzdGFtcCI6ICIyMDIxLTAzLTAzVDAzOjQ4OjE2KzAwOjAwIiwKICAgICJzZXF1ZW5jZSI6IDEsCiAgICAiYWN0aW9ucyI6IFtdCn0K.Qtemcj062ih5j2F7SaMw1Sgms8jhuo-312f9_2unPzLWKrewQNwaHxyZsZCk3M_6r4CKRcHsSzRTYNOF8k2W9A';

const [header = '', payload = '', signature = ''] = validJws.split('.');

// The signature above has a high S; this is its equally valid counterpart with a low one.
const lowSSignature =
    'Qtemcj062ih5j2F7SaMw1Sgms8jhuo-312f9_2unPzIp1UhPvyPl4ONmTm9bIzAECy5SoO1cVQdscYsG3eiqTQ';

describe('verifyJws', () => {
    it('accepts a config signed by the dev key', () => {
        expect(verifyJws(validJws)).toBe(true);
    });

    it('throws when the public key is not defined', () => {
        jest.isolateModules(() => {
            jest.doMock('@trezor/env-utils', () => ({ getJWSPublicKey: () => undefined }));
            const { verifyJws: verifyWithoutKey } = require('./jws') as typeof JwsModule;

            expect(() => verifyWithoutKey(validJws)).toThrow('JWS public key is not defined!');
        });
    });
});

describe.each([
    ['web and desktop', verifyOnWeb],
    ['native', verifyOnNative],
])('verifyJwsWithKey on %s', (_platform, verifyJwsWithKey) => {
    it('accepts a config signed by the key', () => {
        expect(verifyJwsWithKey(validJws, publicKey.dev)).toBe(true);
    });

    it('accepts a signature with a low S', () => {
        const jws = `${header}.${payload}.${lowSSignature}`;

        expect(verifyJwsWithKey(jws, publicKey.dev)).toBe(true);
    });

    it('rejects a tampered payload', () => {
        const jws = `${header}.${payload}A.${signature}`;

        expect(verifyJwsWithKey(jws, publicKey.dev)).toBe(false);
    });

    it('rejects a tampered signature', () => {
        const jws = `${header}.${payload}.${signature.slice(0, -2)}AA`;

        expect(verifyJwsWithKey(jws, publicKey.dev)).toBe(false);
    });

    it('rejects a config signed by another key', () => {
        expect(verifyJwsWithKey(validJws, publicKey.codesign)).toBe(false);
    });

    it('throws when the signature is missing', () => {
        expect(() => verifyJwsWithKey(`${header}.${payload}`, publicKey.dev)).toThrow();
    });
});
