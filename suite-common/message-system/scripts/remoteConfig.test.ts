import * as fs from 'fs';
import * as jws from 'jws';

import { jwsPublicKeys } from '@trezor/env-utils';

import {
    PINNED_JWS_PATH,
    STUB_JWS_PATH,
    assertNoRollback,
    isCodesignBuildEnv,
    parseSourceConfig,
    renderBundledTs,
    signSourceForPreview,
    verifyConfigJws,
    verifyProductionJws,
} from './remoteConfig';
import { DEV_PRIVATE_KEY, signConfigJws } from './signConfigJws';

const sign = (config: object) => signConfigJws(JSON.stringify(config), DEV_PRIVATE_KEY);

describe('verifyConfigJws', () => {
    it('returns the payload and sequence of a valid JWS', () => {
        const configJws = sign({ version: 1, timestamp: 't', sequence: 7, actions: [] });

        expect(verifyConfigJws(configJws, jwsPublicKeys.dev, 'test').sequence).toBe(7);
    });

    it('rejects another key, version or algorithm', () => {
        const configJws = sign({ version: 1, sequence: 7 });
        expect(() => verifyConfigJws(configJws, jwsPublicKeys.codesign, 'test')).toThrow(
            'invalid signature',
        );
        expect(() =>
            verifyConfigJws(sign({ version: 2, sequence: 1 }), jwsPublicKeys.dev, 'test'),
        ).toThrow('version 2');

        const hs256 = jws.sign({ header: { alg: 'HS256' }, payload: '{}', secret: 'x' });
        expect(() => verifyConfigJws(hs256, jwsPublicKeys.dev, 'test')).toThrow('HS256');
    });
});

describe('committed configs', () => {
    it('pins a production config that passes the client checks and the schema', () => {
        const pinnedJws = fs.readFileSync(PINNED_JWS_PATH, 'utf-8');

        expect(verifyProductionJws(pinnedJws, 'pinned').sequence).toBeGreaterThan(0);
        expect(pinnedJws).toBe(pinnedJws.trim());
    });

    it('keeps the stub empty, signed by the develop key with sequence 0', () => {
        const { config, sequence } = verifyConfigJws(
            fs.readFileSync(STUB_JWS_PATH, 'utf-8'),
            jwsPublicKeys.dev,
            'stub',
        );

        expect(sequence).toBe(0);
        expect(config.actions).toEqual([]);
    });
});

describe('assertNoRollback', () => {
    const previous = { jws: 'a', sequence: 5 };

    it('accepts a higher sequence or the same bytes', () => {
        expect(() =>
            assertNoRollback({ current: { jws: 'b', sequence: 6 }, previous, label: 'x' }),
        ).not.toThrow();
        expect(() => assertNoRollback({ current: previous, previous, label: 'x' })).not.toThrow();
    });

    it('rejects a lower sequence and changed bytes under the same sequence', () => {
        expect(() =>
            assertNoRollback({ current: { jws: 'b', sequence: 4 }, previous, label: 'x' }),
        ).toThrow('lower than 5');
        expect(() =>
            assertNoRollback({ current: { jws: 'b', sequence: 5 }, previous, label: 'x' }),
        ).toThrow('same sequence 5');
    });
});

describe('source preview', () => {
    it('rejects written metadata and another version', () => {
        expect(() => parseSourceConfig('{"version":1,"sequence":3}', 's')).toThrow('sequence');
        expect(() => parseSourceConfig('{"version":1,"timestamp":"t"}', 's')).toThrow('timestamp');
        expect(() => parseSourceConfig('{"version":2}', 's')).toThrow('"version": 1');
    });

    it('signs a valid source with the develop key and sequence 0', () => {
        const configJws = signSourceForPreview('{"version":1,"actions":[]}', 'source');
        const { config } = verifyConfigJws(configJws, jwsPublicKeys.dev, 'preview');

        expect(Object.keys(config)).toEqual(['version', 'timestamp', 'sequence', 'actions']);
        expect(config.sequence).toBe(0);
    });

    it('rejects a source that fails the schema', () => {
        expect(() => signSourceForPreview('{"version":1}', 'source')).toThrow('source');
    });
});

it('renders a module exporting the exact JWS', () => {
    expect(renderBundledTs('a.b.c', 'stub')).toContain('export const jws: string = `a.b.c`;');
});

it('treats either codesign flag as a codesign build', () => {
    expect(isCodesignBuildEnv({ IS_CODESIGN_BUILD: 'true' })).toBe(true);
    expect(isCodesignBuildEnv({ EXPO_PUBLIC_CODESIGN_BUILD: 'true' })).toBe(true);
    expect(isCodesignBuildEnv({ IS_CODESIGN_BUILD: 'false' })).toBe(false);
});
