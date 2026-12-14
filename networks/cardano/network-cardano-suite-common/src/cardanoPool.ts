import { bech32 } from '@scure/base';

const CARDANO_POOL_ID_PREFIX = 'pool';
const CARDANO_POOL_KEY_HASH_BYTES = 28;

// A delegation certificate names the pool by its key hash, so an id of another kind, such as a
// DRep id of the same length, must not decode into one.
export const getCardanoPoolIdHex = (poolId: string): string => {
    const { prefix, bytes } = bech32.decodeToBytes(poolId);

    if (prefix !== CARDANO_POOL_ID_PREFIX || bytes.length !== CARDANO_POOL_KEY_HASH_BYTES) {
        throw new Error('Invalid Cardano pool id');
    }

    return Buffer.from(bytes).toString('hex');
};
