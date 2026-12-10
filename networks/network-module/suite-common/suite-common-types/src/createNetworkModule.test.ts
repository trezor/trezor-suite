import { asNetworkSymbol } from '@trezor/network-module-types';

import { type NetworkModuleDefinition, createNetworkModule } from './createNetworkModule';

const createTestResolver = () => {
    const definition: NetworkModuleDefinition<'aaa' | 'taaa'> = {
        icon: {
            getIcons: () => ({ coin: 'coin.svg', network: 'network.svg' }),
            getIconPaths: () => ({ coin: 'coin.svg', network: 'network.svg' }),
        },
        addressValidator: {
            isAddressValid: () => true,
            getAddressType: () => undefined,
        },
        getAccountSyncInterval: symbol => (symbol === 'aaa' ? 40_000 : 60_000),
        getNetworkConfig: () => {
            throw new Error('Network config is not used by resolver tests.');
        },
        signTransaction: () => {
            throw new Error('Sign transaction is not used by resolver tests.');
        },
        namedAddressResolver: {
            supportsNamedAddress: symbol => symbol === 'aaa',
            isNameLike: value => value.endsWith('.name'),
            isAddressLike: value => value.startsWith('0x'),
            resolveNamedAddress: (_symbol, value) =>
                Promise.resolve(value === 'alice.name' ? '0x123' : null),
            reverseResolveAddress: (_symbol, value) =>
                Promise.resolve(value === '0x123' ? 'alice.name' : null),
        },
    };
    const { namedAddressResolver } = createNetworkModule(['aaa', 'taaa'], definition);
    if (!namedAddressResolver) throw new Error('Expected a named address resolver.');

    return namedAddressResolver;
};

describe('createNetworkModule named address resolver', () => {
    it('reports support for supported, disabled, and foreign networks', () => {
        const resolver = createTestResolver();

        expect(resolver.supportsNamedAddress(asNetworkSymbol('aaa'))).toBe(true);
        expect(resolver.supportsNamedAddress(asNetworkSymbol('taaa'))).toBe(false);
        expect(resolver.supportsNamedAddress(asNetworkSymbol('zzz'))).toBe(false);
    });

    it('preserves forward and reverse resolution results', async () => {
        const resolver = createTestResolver();
        const symbol = asNetworkSymbol('aaa');

        await expect(resolver.resolveNamedAddress(symbol, 'alice.name')).resolves.toBe('0x123');
        await expect(resolver.resolveNamedAddress(symbol, 'missing.name')).resolves.toBeNull();
        await expect(resolver.reverseResolveAddress(symbol, '0x123')).resolves.toBe('alice.name');
        await expect(resolver.reverseResolveAddress(symbol, '0x456')).resolves.toBeNull();
    });

    it('rejects foreign symbols through the returned promises', async () => {
        const resolver = createTestResolver();
        const symbol = asNetworkSymbol('zzz');

        await expect(resolver.resolveNamedAddress(symbol, 'alice.name')).rejects.toThrow(
            'Unsupported network symbol: zzz',
        );
        await expect(resolver.reverseResolveAddress(symbol, '0x123')).rejects.toThrow(
            'Unsupported network symbol: zzz',
        );
    });
});

describe('createNetworkModule account sync interval', () => {
    const getAccountSyncInterval = jest.fn((symbol: 'aaa' | 'taaa') =>
        symbol === 'aaa' ? 40_000 : 60_000,
    );
    const networkModule = createNetworkModule(['aaa', 'taaa'], {
        icon: {
            getIcons: () => ({ coin: 'coin.svg', network: 'network.svg' }),
            getIconPaths: () => ({ coin: 'coin.svg', network: 'network.svg' }),
        },
        addressValidator: {
            isAddressValid: () => true,
            getAddressType: () => undefined,
        },
        getNetworkConfig: () => {
            throw new Error('Network config is not used by interval tests.');
        },
        getAccountSyncInterval,
        signTransaction: () => {
            throw new Error('Sign transaction is not used by interval tests.');
        },
    });

    it('uses the interval configured for each supported symbol', () => {
        expect(networkModule.getAccountSyncInterval(asNetworkSymbol('aaa'))).toBe(40_000);
        expect(networkModule.getAccountSyncInterval(asNetworkSymbol('taaa'))).toBe(60_000);
    });

    it('rejects unsupported symbols before looking up their interval', () => {
        getAccountSyncInterval.mockClear();

        expect(() => networkModule.getAccountSyncInterval(asNetworkSymbol('zzz'))).toThrow(
            'Unsupported network symbol: zzz',
        );
        expect(getAccountSyncInterval).not.toHaveBeenCalled();
    });
});
