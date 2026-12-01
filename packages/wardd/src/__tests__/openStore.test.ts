import { Wardd } from '../service';

const WARD_ID = 'ab'.repeat(32);

describe('Wardd.openStore', () => {
    it('hands a cached store only to the credential that opened it', async () => {
        const wardd = await Wardd.create({ dataDir: null, memory: true });
        const a = await wardd.openStore({ wardId: WARD_ID, wardOwnerSecret: '11'.repeat(32) });
        expect(await wardd.openStore({ wardId: WARD_ID, wardOwnerSecret: '11'.repeat(32) })).toBe(
            a,
        );
        // another secret, or none, never reaches the store the first one opened
        expect(
            await wardd.openStore({ wardId: WARD_ID, wardOwnerSecret: '22'.repeat(32) }),
        ).not.toBe(a);
        expect(await wardd.openStore({ wardId: WARD_ID })).not.toBe(a);
        await wardd.close();
    });
});
