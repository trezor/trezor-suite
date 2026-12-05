import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    BLOCKCHAIN,
    type BlockchainEvent,
    type BlockchainInfo,
    TrezorBlockchain,
} from '@trezor/blockchain-core';

import { prepareBlockchainMiddleware } from './blockchainMiddleware';
import { onBlockchainConnectThunk } from './blockchainThunks';

const initStore = () =>
    createTestCompositionRoot<void, unknown>({
        middleware: [prepareBlockchainMiddleware(() => ({}))],
    }).services.store;

const connect = (identity?: string): BlockchainEvent => ({
    type: BLOCKCHAIN.CONNECT,
    payload: { coin: { name: 'Ethereum', shortcut: 'ETH' }, identity } as BlockchainInfo,
});

describe('prepareBlockchainMiddleware', () => {
    beforeEach(() => {
        // the connect handler runs for real, keep it off the network
        jest.spyOn(TrezorBlockchain, 'subscribe').mockResolvedValue({
            success: true,
            payload: { subscribed: true },
        });
    });

    afterEach(() => jest.restoreAllMocks());

    it.each([['walletA@device:0'], [undefined]])(
        'passes the identity of the connected backend (%s) to the connect handler',
        identity => {
            const store = initStore();

            store.dispatch(connect(identity));

            const connects = store.getActions().filter(onBlockchainConnectThunk.pending.match);
            expect(connects).toHaveLength(1);
            expect(connects[0]?.meta.arg).toEqual({ symbol: 'ETH', identity });
        },
    );
});
