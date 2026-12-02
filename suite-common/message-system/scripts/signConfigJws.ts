import * as jws from 'jws';

import { JWS_SIGN_ALGORITHM } from '../src/messageSystemConstants';

// Builds that are not codesigned verify the config with the matching development public key,
// so tests can sign their own configs with it.
// There must be no extra spaces at the beginning of the line.
export const DEV_PRIVATE_KEY = `-----BEGIN EC PRIVATE KEY-----
MHQCAQEEINi7lfZE3Y5U9srS58A+AN7Ul7HeBXsHEfzVzijColOkoAcGBSuBBAAKoUQDQgAEbSUHJlr17+NywPS/w+xMkp3dSD8eWXSuAfFKwonZPe5fL63kISipJC+eJP7Mad0WxgyJoiMsZCV6BZPK2jIFdg==
-----END EC PRIVATE KEY-----`;

export const signConfigJws = (config: string, privateKey: string = DEV_PRIVATE_KEY) =>
    jws.sign({
        header: { alg: JWS_SIGN_ALGORITHM },
        payload: config,
        secret: privateKey,
    });
