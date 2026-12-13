import { type WardStore, Wardd } from './service';

const store = (): Promise<WardStore> =>
    Promise.resolve({
        status: () => Promise.resolve({ counter: 0, root: null }),
        serveEntry: () => Promise.resolve({}),
        applyResult: () => Promise.resolve({ counter: 0, root: null }),
        serveChain: () => Promise.resolve([]),
    });

const WARD_ID = 'ab'.repeat(32);

describe('Wardd.openStore', () => {
    it('hands a cached store only to the credential that opened it', async () => {
        const wardd = await Wardd.create({ openStore: store });
        const a = await wardd.openStore({ wardId: WARD_ID, wardOwnerSecret: '11'.repeat(32) });
        expect(await wardd.openStore({ wardId: WARD_ID, wardOwnerSecret: '11'.repeat(32) })).toBe(
            a,
        );
        expect(
            await wardd.openStore({ wardId: WARD_ID, wardOwnerSecret: '22'.repeat(32) }),
        ).not.toBe(a);
        expect(await wardd.openStore({ wardId: WARD_ID })).not.toBe(a);
        await wardd.close();
    });
});
