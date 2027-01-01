import type { MessageSystem } from '@suite-common/suite-types';
import { decodeJws, type verifyJws } from '@suite-common/suite-utils';
import { scheduleAction } from '@trezor/utils';

import { CONFIG_URL_REMOTE, FETCH_TIMEOUT_IN_MS, JWS_SIGN_ALGORITHM, VERSION } from './constants';

export const getRemoteConfigUrl = (isCodesignBuild: boolean) =>
    isCodesignBuild ? CONFIG_URL_REMOTE.stable : CONFIG_URL_REMOTE.develop;

type ConfigFetch = (url: string, init: { signal?: AbortSignal }) => Promise<Response>;

/** Desktop uses the same Chromium session as the renderer for Tor and request filtering. */
export const fetchRemoteConfigJws = (url: string, request: ConfigFetch) =>
    scheduleAction(
        async signal => {
            const response = await request(url, { signal });

            if (!response.ok) {
                throw Error(response.statusText);
            }

            return response.text();
        },
        { timeout: FETCH_TIMEOUT_IN_MS },
    );

/**
 * Decodes a JWS config, checks its signing algorithm, verifies its authenticity against the
 * bundled public key and returns the payload. Throws on any failure, so an unverified config can
 * never reach condition evaluation.
 */
export const verifyConfigJws = (configJws: string, verify: typeof verifyJws): MessageSystem => {
    const decodedJws = decodeJws(configJws);

    if (!decodedJws) {
        throw Error('Decoding of config failed');
    }

    const algorithmInHeader = decodedJws?.header.alg;
    if (algorithmInHeader !== JWS_SIGN_ALGORITHM) {
        throw Error(`Wrong algorithm in JWS config header: ${algorithmInHeader}`);
    }

    const isAuthenticityValid = verify(configJws, JWS_SIGN_ALGORITHM);

    if (!isAuthenticityValid) {
        throw Error('Config authenticity is invalid');
    }

    const config: MessageSystem = JSON.parse(decodedJws.payload);

    if (
        VERSION !== config.version ||
        !Number.isSafeInteger(config.sequence) ||
        !Array.isArray(config.actions)
    ) {
        throw Error('Config version is not supported');
    }

    return config;
};

export type ConfigSequenceComparison = 'newer' | 'same' | 'older';

/** The caller decides whether to allow an older config for an explicit local override. */
export const compareConfigSequence = (
    currentSequence: number,
    acquiredSequence: number,
): ConfigSequenceComparison => {
    if (currentSequence < acquiredSequence) {
        return 'newer';
    }

    if (currentSequence === acquiredSequence) {
        return 'same';
    }

    return 'older';
};
