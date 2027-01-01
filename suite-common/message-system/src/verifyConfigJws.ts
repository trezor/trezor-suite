import { JWS_SIGN_ALGORITHM, VERSION } from '@suite-common/message-system-core';
import type { MessageSystem } from '@suite-common/suite-types';
import { decodeJws, verifyJws } from '@suite-common/suite-utils';

/**
 * Decodes a JWS config, checks its signing algorithm, verifies its authenticity against the
 * bundled public key and returns the payload. Throws on any failure, so an unverified config can
 * never reach condition evaluation.
 */
export const verifyConfigJws = (configJws: string): MessageSystem => {
    const decodedJws = decodeJws(configJws);

    if (!decodedJws) {
        throw Error('Decoding of config failed');
    }

    const algorithmInHeader = decodedJws.header.alg;
    if (algorithmInHeader !== JWS_SIGN_ALGORITHM) {
        throw Error('Wrong algorithm in JWS config header');
    }

    const isAuthenticityValid = verifyJws(configJws, JWS_SIGN_ALGORITHM);

    if (!isAuthenticityValid) {
        throw Error('Config authenticity is invalid');
    }

    const config: MessageSystem = JSON.parse(decodedJws.payload);

    if (VERSION !== config.version) {
        throw Error('Config version is not supported');
    }

    return config;
};
