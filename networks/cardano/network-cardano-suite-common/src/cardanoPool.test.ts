import { getCardanoPoolIdHex } from './cardanoPool';

// Everstake's EVE9 pool, as wallet-constants names it in both spellings.
const EVE9_POOL = {
    bech32: 'pool1xflehvzad4wr6rrvf6eea65jst5af0r4k0rh4xvmnqgvkzt3xjt',
    hex: '327f9bb05d6d5c3d0c6c4eb39eea9282e9d4bc75b3c77a999b9810cb',
};

// Everstake's DRep in the legacy CIP-105 spelling: a 28-byte key hash under the `drep` prefix.
const CIP105_DREP_ID = 'drep1ectemlv45xsnvenfgkhwsxncfvxev4qllj7x5w6vlfc7kmd9zcs';

describe('getCardanoPoolIdHex', () => {
    it('decodes a bech32 pool id to the hex of its key hash', () => {
        expect(getCardanoPoolIdHex(EVE9_POOL.bech32)).toBe(EVE9_POOL.hex);
    });

    it('accepts the id in upper case', () => {
        expect(getCardanoPoolIdHex(EVE9_POOL.bech32.toUpperCase())).toBe(EVE9_POOL.hex);
    });

    it.each([
        ['an id that is not bech32', 'not-a-pool-id'],
        ['a DRep id of a key hash of the same length', CIP105_DREP_ID],
        ['an id with a bad checksum', `${EVE9_POOL.bech32.slice(0, -1)}q`],
    ])('throws on %s', (_name, poolId) => {
        expect(() => getCardanoPoolIdHex(poolId)).toThrow();
    });
});
