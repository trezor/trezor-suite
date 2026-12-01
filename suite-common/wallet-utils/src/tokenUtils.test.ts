import type { TokenInfo, TokenTransfer } from '@trezor/blockchain-link-types';

import { getContractAddressForNetworkSymbolFixtures } from './__fixtures__/tokenUtils';
import {
    getContractAddressForNetworkSymbol,
    getErc4626Contracts,
    getHeldNftItems,
    isTokenTransferMatchesSearch,
    shouldUppercaseTokenSymbol,
    sortTokensByName,
} from './tokenUtils';

describe('isTokenTransferMatchesSearch', () => {
    const usdt = {
        type: 'sent',
        contract: '0xdac17f958d2ee523a2206206994597c13d831ec7',
        name: 'Tether USD',
        symbol: 'USDT',
        decimals: 6,
        amount: '100',
    } as TokenTransfer;

    it('matches token name by word prefix', () => {
        expect(isTokenTransferMatchesSearch(usdt, 'teth')).toBe(true);
        expect(isTokenTransferMatchesSearch(usdt, 'usd')).toBe(true);
    });

    it('does not match token name by word infix', () => {
        expect(isTokenTransferMatchesSearch(usdt, 'eth')).toBe(false);
    });

    it('matches token symbol and contract by substring', () => {
        expect(isTokenTransferMatchesSearch(usdt, 'sdt')).toBe(true);
        expect(isTokenTransferMatchesSearch(usdt, 'dac17f')).toBe(true);
    });
});

describe('getContractAddressForNetworkSymbol', () => {
    getContractAddressForNetworkSymbolFixtures.forEach(
        ({ testName, symbol, contractAddress, expected }) => {
            test(testName, () => {
                const result = getContractAddressForNetworkSymbol(symbol, contractAddress);
                expect(result).toBe(expected);
            });
        },
    );
});

describe('getErc4626Contracts', () => {
    const vaultToken: TokenInfo = {
        standard: 'ERC20',
        contract: '0xVault',
        decimals: 6,
        protocols: ['erc4626'],
    };

    const plainToken: TokenInfo = {
        standard: 'ERC20',
        contract: '0xPlain',
        decimals: 6,
    };

    it('returns normalized contracts of ERC4626 tokens', () => {
        expect(getErc4626Contracts([plainToken, vaultToken])).toEqual(new Set(['0xvault']));
    });

    it('returns an empty set when tokens are undefined', () => {
        expect(getErc4626Contracts(undefined)).toEqual(new Set());
    });
});

describe('sortTokensByName', () => {
    it('sorts tokens alphabetically by name regardless of case', () => {
        const tokens = [
            { name: 'Tether USD' },
            { name: 'chainlink' },
            { name: 'Aave' },
            { name: 'USD Coin' },
        ];

        expect([...tokens].sort(sortTokensByName).map(token => token.name)).toEqual([
            'Aave',
            'chainlink',
            'Tether USD',
            'USD Coin',
        ]);
    });

    it('places tokens without a name first', () => {
        const tokens = [{ name: 'Aave' }, { name: undefined }, { name: 'chainlink' }];

        expect([...tokens].sort(sortTokensByName).map(token => token.name)).toEqual([
            undefined,
            'Aave',
            'chainlink',
        ]);
    });
});

describe('shouldUppercaseTokenSymbol', () => {
    it.each(['STELLAR-CLASSIC', 'STELLAR-CONTRACT'] as const)(
        'preserves the case-sensitive %s asset code',
        standard => {
            expect(shouldUppercaseTokenSymbol({ standard })).toBe(false);
        },
    );

    it('uppercases a symbol without a standard', () => {
        expect(shouldUppercaseTokenSymbol({})).toBe(true);
    });
});

describe('getHeldNftItems', () => {
    it('lists each single-token id as one item', () => {
        expect(getHeldNftItems({ ids: ['1', '2'] })).toEqual([
            { id: '1', amount: '1' },
            { id: '2', amount: '1' },
        ]);
    });

    it('lists a multi-token id with the quantity held', () => {
        expect(getHeldNftItems({ multiTokenValues: [{ id: '42', value: '3' }] })).toEqual([
            { id: '42', amount: '3' },
        ]);
    });

    it('leaves out multi-token entries without an id or without a positive quantity', () => {
        expect(
            getHeldNftItems({
                multiTokenValues: [
                    { value: '3' },
                    { id: '1', value: '0' },
                    { id: '2' },
                    { id: '3', value: '2' },
                ],
            }),
        ).toEqual([{ id: '3', amount: '2' }]);
    });
});
