import { verify } from 'jws';

/** Metro backs `jws` with native OpenSSL, which is much faster than JS curve math in Hermes. */
export const verifyJwsWithKey = (jws: string, publicKey: string) => verify(jws, 'ES256', publicKey);
