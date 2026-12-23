import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { indexEvmAccounts } from './evmAccountSelectors';

describe('EVM account membership', () => {
    const descriptor = asAccountDescriptor('0xABc');
    const base = mockWalletAccount({ symbol: asNetworkSymbol('base'), descriptor });
    const polygon = mockWalletAccount({
        symbol: asNetworkSymbol('pol'),
        descriptor: asAccountDescriptor('0xabc'),
    });

    it('combines the same address without requiring Ethereum and keeps wallet boundaries', () => {
        const accounts = [
            base,
            polygon,
            mockWalletAccount({
                symbol: asNetworkSymbol('eth'),
                descriptor,
                deviceState: 'other@device:0',
            }),
            mockWalletAccount({
                symbol: asNetworkSymbol('op'),
                descriptor: asAccountDescriptor('0xdef'),
            }),
            mockWalletAccount({ symbol: asNetworkSymbol('arb'), descriptor, visible: false }),
            mockWalletAccount({ symbol: asNetworkSymbol('avax'), descriptor }, undefined, {
                failed: true,
                error: 'offline',
            }),
        ];

        expect(indexEvmAccounts(accounts).get(polygon.key)).toEqual([base, polygon]);
    });

    it.each([
        { accountType: 'ledger', path: "m/44'/60'/1'/0/0" },
        { accountType: 'legacy', path: "m/44'/60'/0'/0" },
    ] as const)(
        'groups $accountType addresses across networks, including Arc',
        ({ accountType, path }) => {
            const eth = mockWalletAccount({
                symbol: asNetworkSymbol('eth'),
                accountType,
                path,
                descriptor,
            });
            const arc = mockWalletAccount({
                symbol: asNetworkSymbol('arc'),
                accountType,
                path,
                descriptor,
            });

            expect(indexEvmAccounts([arc, eth]).get(arc.key)).toEqual([eth, arc]);
        },
    );

    it('keeps testnets, other derivations and imports outside the standard account', () => {
        const testnet = mockWalletAccount({ symbol: asNetworkSymbol('tsep'), descriptor });
        const separate = [
            testnet,
            mockWalletAccount({ symbol: asNetworkSymbol('etc'), descriptor }),
            mockWalletAccount({
                symbol: asNetworkSymbol('eth'),
                descriptor,
                accountType: 'ledger',
            }),
            mockWalletAccount({ symbol: asNetworkSymbol('op'), descriptor, imported: true }),
            mockWalletAccount({
                symbol: asNetworkSymbol('arb'),
                descriptor,
                path: "m/44'/60'/0'/0/2",
            }),
        ];

        expect(indexEvmAccounts([base, ...separate]).get(base.key)).toEqual([base]);
        expect(indexEvmAccounts(separate).has(testnet.key)).toBe(false);
    });
});
