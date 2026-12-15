import { getBlockUrl, getParsedExplorerUrls, getTxExplorerUrl } from './getExplorerUrls';
import { type Explorer } from './networkTypes';

const explorer: Explorer = {
    base: 'https://btc1.trezor.io',
    tx: 'tx',
    address: 'address',
};

describe('getTxExplorerUrl', () => {
    it('builds the transaction page of the explorer', () => {
        expect(getTxExplorerUrl(explorer, 'txid')).toBe('https://btc1.trezor.io/tx/txid');
    });

    it('appends the query string the explorer needs', () => {
        expect(getTxExplorerUrl({ ...explorer, queryString: '?cluster=devnet' }, 'txid')).toBe(
            'https://btc1.trezor.io/tx/txid?cluster=devnet',
        );
    });

    it('has nothing to build without an explorer', () => {
        expect(getTxExplorerUrl(undefined, 'txid')).toBeUndefined();
    });

    // The id can come from a trade provider, so it must not be able to leave the transaction path.
    it('encodes an id that would otherwise alter the path or the query', () => {
        expect(getTxExplorerUrl(explorer, '../../evil?x=1')).toBe(
            'https://btc1.trezor.io/tx/..%2F..%2Fevil%3Fx%3D1',
        );
    });
});

describe('getParsedExplorerUrls', () => {
    it('keeps the block path next to the other ones', () => {
        expect(
            getParsedExplorerUrls({
                base: 'https://xrpscan.com',
                tx: 'https://xrpscan.com/tx/',
                address: 'https://xrpscan.com/account/',
                block: 'https://xrpscan.com/ledger/',
            }),
        ).toMatchObject({ base: 'https://xrpscan.com', tx: 'tx', block: 'ledger' });
    });
});

describe('getBlockUrl', () => {
    const blockExplorer: Explorer = { ...explorer, block: 'block' };
    const ledgerExplorer: Explorer = { ...explorer, block: 'ledger' };

    it.each([
        ['ethereum', 'https://etherscan.io', 'https://etherscan.io/block/923456'],
        ['tron', 'https://tronscan.org', 'https://tronscan.org/block/923456'],
        ['solana', 'https://solscan.io', 'https://solscan.io/block/923456'],
    ] as const)('links a block of %s by its number', (networkType, base, expectedUrl) => {
        expect(
            getBlockUrl({
                explorer: { ...blockExplorer, base },
                networkType,
                blockHeight: 923456,
            }),
        ).toBe(expectedUrl);
    });

    it.each([
        ['ripple', 'https://xrpscan.com', 'https://xrpscan.com/ledger/923456'],
        [
            'stellar',
            'https://stellar.expert/explorer/public',
            'https://stellar.expert/explorer/public/ledger/923456',
        ],
    ] as const)('links a ledger of %s by its sequence', (networkType, base, expectedUrl) => {
        expect(
            getBlockUrl({
                explorer: { ...ledgerExplorer, base },
                networkType,
                blockHeight: 923456,
            }),
        ).toBe(expectedUrl);
    });

    it('links a bitcoin block by its hash, and by its height when the backend sent no hash', () => {
        const params = {
            explorer: { ...blockExplorer, base: 'https://mempool.space' },
            networkType: 'bitcoin',
            blockHeight: 923456,
        } as const;

        expect(getBlockUrl({ ...params, blockHash: '00000000abc' })).toBe(
            'https://mempool.space/block/00000000abc',
        );
        expect(getBlockUrl(params)).toBe('https://mempool.space/block/923456');
    });

    it('links a cardano block by its hash only', () => {
        const params = {
            explorer: { ...blockExplorer, base: 'https://cexplorer.io' },
            networkType: 'cardano',
            blockHeight: 923456,
        } as const;

        expect(getBlockUrl({ ...params, blockHash: 'f0e1d2' })).toBe(
            'https://cexplorer.io/block/f0e1d2',
        );
        expect(getBlockUrl(params)).toBeUndefined();
    });

    it('never uses the blockhash of a solana transaction, which is not the hash of its block', () => {
        expect(
            getBlockUrl({
                explorer: { ...blockExplorer, base: 'https://solscan.io' },
                networkType: 'solana',
                blockHeight: 923456,
                blockHash: 'recentBlockhash',
            }),
        ).toBe('https://solscan.io/block/923456');
    });

    it('appends the query string the explorer needs', () => {
        expect(
            getBlockUrl({
                explorer: {
                    ...blockExplorer,
                    base: 'https://solscan.io',
                    queryString: '?cluster=devnet',
                },
                networkType: 'solana',
                blockHeight: 923456,
            }),
        ).toBe('https://solscan.io/block/923456?cluster=devnet');
    });

    it('does not double the slash of a base or a path that ends with one', () => {
        expect(
            getBlockUrl({
                explorer: { ...blockExplorer, base: 'https://snowscan.xyz/', block: '/block/' },
                networkType: 'ethereum',
                blockHeight: 923456,
            }),
        ).toBe('https://snowscan.xyz/block/923456');
    });

    it.each([
        ['there is no explorer', { explorer: undefined, blockHeight: 923456 }],
        ['the explorer has no block page', { explorer, blockHeight: 923456 }],
        ['the transaction has no block yet', { explorer: blockExplorer, blockHeight: undefined }],
        ['the block height is the pending marker', { explorer: blockExplorer, blockHeight: -1 }],
        ['the block height is zero', { explorer: blockExplorer, blockHeight: 0 }],
    ])('has nothing to build when %s', (_, params) => {
        expect(getBlockUrl({ ...params, networkType: 'ethereum' })).toBeUndefined();
    });
});
