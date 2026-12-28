import { BackendWebsocketServerMock } from '@trezor/e2e-utils';

import { BlockchainLink } from '../../index';
import {
    // blockbookWorkerFactory,
    blockbookModuleFactory,
} from '../__fixtures__/integrationWorker';

const backends = [
    // TODO: nodejs tests are failing, fix it.
    // {
    //     name: 'nodejs-build:blockbook',
    //     type: 'blockbook',
    //     worker: blockbookWorkerFactory,
    // },
    {
        name: 'module-build:blockbook',
        type: 'blockbook',
        worker: blockbookModuleFactory,
    },
];

backends.forEach(b => {
    describe(`Blockbook ${b.name}`, () => {
        let server: BackendWebsocketServerMock;
        let blockchain: BlockchainLink;

        beforeEach(async () => {
            server = await BackendWebsocketServerMock.create('blockbook');
            blockchain = new BlockchainLink({
                name: b.name,
                worker: b.worker,
                server: [`ws://localhost:${server.options.port}`],
                debug: false,
            });
        });

        afterEach(() => {
            blockchain.dispose();
            server.close();
        });

        it('Get info', async () => {
            const result = await blockchain.getInfo();
            expect(result).toEqual({
                name: 'TestMock',
                shortcut: 'test',
                network: 'test',
                decimals: 9,
                blockHeight: 1,
                url: expect.any(String),
            });
        });

        it('Get info error', async () => {
            server.setFixtures([
                { method: 'getInfo', response: { data: { error: { message: 'Error msg' } } } },
            ]);

            await expect(blockchain.getInfo()).rejects.toMatchObject({
                code: 'blockchain_link/websocket_error_message',
                message: 'Error msg',
            });
        });
    });
});
