import { getBitcoinNetworkOrThrow } from '@trezor/connect-core/src/data/coinInfo';

import { getNetworkLabel } from './methodInfo';

describe('getNetworkLabel', () => {
    it('names the network in a label', () => {
        expect(getNetworkLabel('Export #NETWORK address', { name: 'Ethereum' })).toBe(
            'Export Ethereum address',
        );
        expect(getNetworkLabel('Sign #NETWORK message', { name: 'Ethereum Testnet Sepolia' })).toBe(
            'Sign Testnet message',
        );
    });

    it('leaves out a network it does not know', () => {
        expect(getNetworkLabel('Sign #NETWORK message')).toBe('Sign message');
    });

    it('names a bitcoin network by its label', () => {
        expect(getNetworkLabel('Export #NETWORK address', getBitcoinNetworkOrThrow('bch'))).toBe(
            'Export Bitcoin Cash address',
        );
        expect(getNetworkLabel('Sign #NETWORK message', getBitcoinNetworkOrThrow('tltc'))).toBe(
            'Sign Litecoin Testnet message',
        );
    });
});
