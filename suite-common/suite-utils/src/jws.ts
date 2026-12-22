import { decode } from 'jws';

import { getJWSPublicKey } from '@trezor/env-utils';

import { verifyJwsWithKey } from './verifyJwsWithKey';

const authenticityPublicKey = getJWSPublicKey();

export const verifyJws = (jws: string) => {
    if (!authenticityPublicKey) {
        throw Error('JWS public key is not defined!');
    }

    return verifyJwsWithKey(jws, authenticityPublicKey);
};

export const decodeJws = decode;
