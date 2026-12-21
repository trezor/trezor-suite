import { getEvmTransactionHash } from './evmTransactionHash';

describe('getEvmTransactionHash', () => {
    it('hashes the serialized bytes with keccak-256, as a node names the transaction', () => {
        expect(getEvmTransactionHash('0x')).toBe(
            '0xc5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470',
        );
        expect(getEvmTransactionHash('0x616263')).toBe(
            '0x4e03657aea45a94fc7d47ba826c8d667c0d1e6e33a64a036ec44f58fa12d6c45',
        );
    });

    it('reads the serialized transaction with or without the prefix, in either case', () => {
        expect(getEvmTransactionHash('616263')).toBe(getEvmTransactionHash('0x616263'));
        expect(getEvmTransactionHash('0xABCDEF')).toBe(getEvmTransactionHash('0xabcdef'));
    });
});
