import * as fs from 'fs-extra';
import * as jws from 'jws';
import { join } from 'path';

import { jwsPublicKeys } from '@trezor/env-utils';
import { validateJsonSchema } from '@trezor/node-utils';

import { PACKAGE_ROOT, SCHEMA_PATH } from './constants';
import { DEV_PRIVATE_KEY, signConfigJws } from './signConfigJws';
import {
    JWS_CONFIG_FILENAME_LOCAL,
    JWS_CONFIG_FILENAME_REMOTE,
    JWS_SIGN_ALGORITHM,
    VERSION,
} from '../src/messageSystemConstants';

/*
 * Switch on after the first production release from trezor-suite-remote-config, together with
 * `yarn remote-config:update`. Until then, codesign builds keep signing config/config.v1.json with
 * the production key (sign-config.ts).
 */
export const IS_PINNED_CONFIG_ENABLED = false;

// The production config released by trezor-suite-remote-config, bundled by codesign builds.
export const PINNED_JWS_PATH = join(PACKAGE_ROOT, 'pinned', JWS_CONFIG_FILENAME_REMOTE);
export const PINNED_JWS_REPO_PATH = `suite-common/message-system/pinned/${JWS_CONFIG_FILENAME_REMOTE}`;

// An empty config with sequence 0 signed by the develop key, bundled by all other builds.
export const STUB_JWS_PATH = join(PACKAGE_ROOT, 'stub', JWS_CONFIG_FILENAME_REMOTE);

export const BUNDLED_TS_PATH = join(PACKAGE_ROOT, 'files', JWS_CONFIG_FILENAME_LOCAL);

export const CONFIG_URL_RELEASES_BASE = 'https://data.trezor.io/config/releases';
export const getProductionReleaseUrl = (sequence: number) =>
    `${CONFIG_URL_RELEASES_BASE}/production-${sequence}/${JWS_CONFIG_FILENAME_REMOTE}`;

// Test metadata: sequence 0 never blocks a live develop config in a client.
export const TEST_TIMESTAMP = '1970-01-01T00:00:00+00:00';
export const TEST_SEQUENCE = 0;

const METADATA_KEYS = ['timestamp', 'sequence'] as const;

type ConfigObject = Record<string, unknown> & { version?: unknown; sequence?: unknown };

export type VerifiedConfig = {
    config: ConfigObject;
    payload: string;
    sequence: number;
};

// Checks what a Suite client checks: algorithm, signature and version.
export const verifyConfigJws = (
    configJws: string,
    publicKey: string,
    label: string,
): VerifiedConfig => {
    const decoded = jws.decode(configJws);
    if (!decoded) throw Error(`${label} cannot be decoded.`);

    if (decoded.header.alg !== JWS_SIGN_ALGORITHM) {
        throw Error(
            `${label} uses algorithm ${decoded.header.alg}, expected ${JWS_SIGN_ALGORITHM}.`,
        );
    }

    const isSignatureValid = (() => {
        try {
            return jws.verify(configJws, JWS_SIGN_ALGORITHM, publicKey);
        } catch {
            return false;
        }
    })();
    if (!isSignatureValid) throw Error(`${label} has an invalid signature.`);

    const payload =
        typeof decoded.payload === 'string' ? decoded.payload : JSON.stringify(decoded.payload);
    let config: ConfigObject;
    try {
        config = JSON.parse(payload);
    } catch (error) {
        throw Error(`${label} payload is not JSON: ${error.message}`, { cause: error });
    }

    if (config.version !== VERSION) {
        throw Error(`${label} has version ${config.version}, expected ${VERSION}.`);
    }
    if (typeof config.sequence !== 'number' || !Number.isInteger(config.sequence)) {
        throw Error(`${label} has an invalid sequence ${config.sequence}.`);
    }

    return { config, payload, sequence: config.sequence };
};

const readSchema = () => fs.readFileSync(SCHEMA_PATH, 'utf-8');

export const verifyProductionJws = (configJws: string, label: string) => {
    const verified = verifyConfigJws(configJws, jwsPublicKeys.codesign, label);
    try {
        validateJsonSchema(verified.payload, readSchema());
    } catch (error) {
        throw Error(`${label}: ${error.message}`, { cause: error });
    }

    return verified;
};

/*
 * A pinned config must never go back: its sequence must not drop against the target branch, and
 * the same sequence must keep the same bytes.
 */
export const assertNoRollback = ({
    current,
    previous,
    label,
}: {
    current: { jws: string; sequence: number };
    previous: { jws: string; sequence: number };
    label: string;
}) => {
    if (current.sequence < previous.sequence) {
        throw Error(
            `${label} has sequence ${current.sequence}, lower than ${previous.sequence} it replaces.`,
        );
    }
    if (current.sequence === previous.sequence && current.jws !== previous.jws) {
        throw Error(`${label} changed its bytes under the same sequence ${current.sequence}.`);
    }
};

export const parseSourceConfig = (text: string, label: string): ConfigObject => {
    let source: unknown;
    try {
        source = JSON.parse(text);
    } catch (error) {
        throw Error(`${label} is not valid JSON: ${error.message}`, { cause: error });
    }
    if (typeof source !== 'object' || source === null || Array.isArray(source)) {
        throw Error(`${label} must be a JSON object.`);
    }

    const sourceConfig = source as ConfigObject;
    const writtenMetadata = METADATA_KEYS.filter(key => key in sourceConfig);
    if (writtenMetadata.length > 0) {
        throw Error(`${label} must not contain ${writtenMetadata.join(' or ')}.`);
    }
    if (sourceConfig.version !== VERSION) {
        throw Error(`${label} must have "version": ${VERSION}.`);
    }

    return sourceConfig;
};

const withMetadata = (source: ConfigObject, timestamp: string, sequence: number) => {
    const { version, ...rest } = source;

    return { version, timestamp, sequence, ...rest };
};

// Signs a trezor-suite-remote-config source with the develop key and test metadata.
export const signSourceForPreview = (sourceText: string, label: string) => {
    const source = parseSourceConfig(sourceText, label);

    // The schema requires sequence >= 1, so validate as a release would, then sign with 0.
    try {
        validateJsonSchema(JSON.stringify(withMetadata(source, TEST_TIMESTAMP, 1)), readSchema());
    } catch (error) {
        throw Error(`${label}: ${error.message}`, { cause: error });
    }

    const payload = `${JSON.stringify(withMetadata(source, TEST_TIMESTAMP, TEST_SEQUENCE), null, 4)}\n`;

    return signConfigJws(payload, DEV_PRIVATE_KEY);
};

const BUNDLED_HEADER_PREFIX = '// Generated by `yarn remote-config:build` from ';
const LEGACY_HEADER_PATTERN = /^\/\/ Autogenerated by sign-config script\.$/;

export type BundledOrigin = 'pinned' | 'stub' | 'legacy' | `source ${string}`;

export const renderBundledTs = (configJws: string, origin: BundledOrigin) =>
    `${BUNDLED_HEADER_PREFIX}${origin}. Do not edit.
export const jws: string = \`${configJws}\`;
`;

export const readBundledOrigin = (): string | undefined => {
    if (!fs.existsSync(BUNDLED_TS_PATH)) return undefined;
    const [firstLine = ''] = fs.readFileSync(BUNDLED_TS_PATH, 'utf-8').split('\n', 1);

    if (firstLine.startsWith(BUNDLED_HEADER_PREFIX)) {
        return firstLine.slice(BUNDLED_HEADER_PREFIX.length).replace(/\. Do not edit\.$/, '');
    }

    // Written by `yarn message-system-sign-config` (sign-config.ts) from config/config.v1.json.
    return LEGACY_HEADER_PATTERN.test(firstLine) ? 'legacy' : undefined;
};

export const writeBundledTs = (configJws: string, origin: BundledOrigin) => {
    fs.outputFileSync(BUNDLED_TS_PATH, renderBundledTs(configJws, origin));
};

export const isCodesignBuildEnv = (env: NodeJS.ProcessEnv = process.env) =>
    env.IS_CODESIGN_BUILD === 'true' || env.EXPO_PUBLIC_CODESIGN_BUILD === 'true';
