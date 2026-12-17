import type { TokenInfo, TokenTransfer } from '@trezor/blockchain-link-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getContractAddressForNetworkSymbolFixtures } from './__fixtures__/tokenUtils';
import {
    getContractAddressForNetworkSymbol,
    getErc4626Contracts,
    getReceivedTokenAmount,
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

describe('getReceivedTokenAmount', () => {
    const ethSymbol = asNetworkSymbol('eth');
    const ACCOUNT_ADDRESS = '0xAbCd111111111111111111111111111111111111';
    const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';
    const USDC_ADDRESS = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48';
    // Blockbook reports EIP-55 mixed casing; the token is matched case-insensitively.
    const USDC_CHECKSUMMED_ADDRESS = '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48';
    const VAULT_ADDRESS = '0x2222222222222222222222222222222222222222';

    const token = { contract: USDC_ADDRESS, decimals: 6 };

    const receivedUsdc = (amount: string): TokenTransfer => ({
        type: 'recv',
        standard: 'ERC20',
        amount,
        from: ZERO_ADDRESS,
        to: ACCOUNT_ADDRESS,
        contract: USDC_CHECKSUMMED_ADDRESS,
        symbol: 'USDC',
        decimals: 6,
    });

    const sentShares = (amount: string): TokenTransfer => ({
        type: 'sent',
        standard: 'ERC20',
        amount,
        from: ACCOUNT_ADDRESS,
        to: VAULT_ADDRESS,
        contract: VAULT_ADDRESS,
        symbol: 'trUSDC',
        decimals: 18,
    });

    it('reads the amount from the incoming transfer of the token', () => {
        const amount = getReceivedTokenAmount({
            recipient: ACCOUNT_ADDRESS,
            networkSymbol: ethSymbol,
            transaction: { tokens: [sentShares('95000000000000000000'), receivedUsdc('95123456')] },
            token,
        });

        expect(amount).toBe('95.123456');
    });

    it('sums only transfers to the recipient regardless of EVM address casing', () => {
        const amount = getReceivedTokenAmount({
            recipient: ACCOUNT_ADDRESS,
            networkSymbol: ethSymbol,
            transaction: {
                tokens: [
                    receivedUsdc('1000000'),
                    { ...receivedUsdc('500000'), to: ACCOUNT_ADDRESS.toLowerCase() },
                    { ...receivedUsdc('250000'), to: VAULT_ADDRESS },
                ],
            },
            token,
        });

        expect(amount).toBe('1.5');
    });

    it('formats with the token decimals and without an exponent', () => {
        const amount = getReceivedTokenAmount({
            recipient: ACCOUNT_ADDRESS,
            networkSymbol: ethSymbol,
            transaction: { tokens: [receivedUsdc('1')] },
            token: { contract: USDC_ADDRESS, decimals: 18 },
        });

        expect(amount).toBe('0.000000000000000001');
    });

    it('ignores outgoing transfers of the token', () => {
        const amount = getReceivedTokenAmount({
            recipient: ACCOUNT_ADDRESS,
            networkSymbol: ethSymbol,
            transaction: { tokens: [{ ...receivedUsdc('1000000'), type: 'sent' }] },
            token,
        });

        expect(amount).toBeNull();
    });

    it('is null when the transaction lists no transfer of the token', () => {
        const amount = getReceivedTokenAmount({
            recipient: ACCOUNT_ADDRESS,
            networkSymbol: ethSymbol,
            transaction: { tokens: [sentShares('95000000000000000000')] },
            token,
        });

        expect(amount).toBeNull();
    });

    it('is null when a transfer amount is not a number', () => {
        const amount = getReceivedTokenAmount({
            recipient: ACCOUNT_ADDRESS,
            networkSymbol: ethSymbol,
            transaction: { tokens: [receivedUsdc('not-a-number')] },
            token,
        });

        expect(amount).toBeNull();
    });
});
