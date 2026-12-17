import { defaultEarnStakingWorkerBaseUrl, earnStakingWorkerBaseUrl } from '../../context';

import { reportTronVoteTxid } from './index';

const TXID = 'd28132bf655fb2f82f70d1d3a946cf994f40c4d129ac634dc2cef422b77678ff';

describe(reportTronVoteTxid.name, () => {
    beforeAll(() => {
        earnStakingWorkerBaseUrl.set(defaultEarnStakingWorkerBaseUrl);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('posts the vote report the legacy thunk posted', async () => {
        const fetchSpy = jest
            .spyOn(globalThis, 'fetch')
            .mockImplementation(() => Promise.resolve(Response.json({})));

        await expect(reportTronVoteTxid(TXID)).resolves.toEqual({ success: true });

        const [input, init] = fetchSpy.mock.calls[0] ?? [];
        const request = new Request(input ?? '', init);

        expect(request.url).toBe(`${defaultEarnStakingWorkerBaseUrl}/report`);
        expect(request.method).toBe('POST');
        await expect(request.json()).resolves.toMatchObject({
            txid: TXID,
            network: 'tron',
            kind: 'vote',
        });
    });

    it('names the API a failed report was sent to', async () => {
        jest.spyOn(globalThis, 'fetch').mockImplementation(() =>
            Promise.resolve(new Response('down', { status: 503 })),
        );

        await expect(reportTronVoteTxid(TXID)).resolves.toEqual({
            success: false,
            source: defaultEarnStakingWorkerBaseUrl,
        });
    });
});
