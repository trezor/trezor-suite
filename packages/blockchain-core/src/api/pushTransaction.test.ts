import { BlockchainLink } from '@trezor/blockchain-link';
import type { PushTransaction } from '@trezor/connect-common';

import { pushTransaction } from './pushTransaction';
import { setCustomBackend } from './setCustomBackend';
import { dispose } from '../backend/BlockchainLink';

const CUSTOM_SOLANA_BACKEND = { type: 'solana', url: ['https://my-solana-rpc.example.com'] };

describe('pushTransaction', () => {
    const postMessage = jest.fn();
    let linkPushTransaction: jest.SpyInstance;

    beforeEach(() => {
        linkPushTransaction = jest.spyOn(BlockchainLink.prototype, 'pushTransaction');
    });

    afterEach(async () => {
        jest.restoreAllMocks();
        await setCustomBackend({ coin: 'SOL' });
        await setCustomBackend({ coin: 'ETH' });
        dispose();
    });

    const push = (coin: PushTransaction['coin'], disableAlternativeRPC?: boolean) =>
        pushTransaction({ coin, tx: 'abcd', disableAlternativeRPC }, postMessage);

    it('keeps the MEV relay opt-in on the default Solana backend', async () => {
        await push('sol', false);

        expect(linkPushTransaction).toHaveBeenCalledWith({
            hex: 'abcd',
            disableAlternativeRPC: false,
        });
    });

    it.each([false, undefined])(
        'never sends a custom Solana backend to the MEV relay (disableAlternativeRPC=%s)',
        async disableAlternativeRPC => {
            await setCustomBackend({ coin: 'SOL', blockchainLink: CUSTOM_SOLANA_BACKEND });

            await push('sol', disableAlternativeRPC);

            expect(linkPushTransaction).toHaveBeenCalledWith({
                hex: 'abcd',
                disableAlternativeRPC: true,
            });
        },
    );

    it('restores the MEV relay opt-in once the custom Solana backend is removed', async () => {
        await setCustomBackend({ coin: 'SOL', blockchainLink: CUSTOM_SOLANA_BACKEND });
        await setCustomBackend({ coin: 'SOL', blockchainLink: { type: 'solana', url: [] } });

        await push('sol', false);

        expect(linkPushTransaction).toHaveBeenCalledWith({
            hex: 'abcd',
            disableAlternativeRPC: false,
        });
    });

    it('passes the opt-in through to a custom non-Solana backend', async () => {
        await setCustomBackend({
            coin: 'ETH',
            blockchainLink: { type: 'blockbook', url: ['https://my-blockbook.example.com'] },
        });

        await push('eth', false);

        expect(linkPushTransaction).toHaveBeenCalledWith({
            hex: 'abcd',
            disableAlternativeRPC: false,
        });
    });
});
