import { type Network, getNetwork } from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getComposeAddressPlaceholder } from './composeAddressPlaceholderUtils';

describe('getComposeAddressPlaceholder', () => {
    describe('bitcoin', () => {
        it('returns change address as fallback when no device is provided', async () => {
            const account = {
                networkType: 'bitcoin',
                symbol: 'btc',
                addresses: {
                    change: [{ address: 'bc1qChangeAddress' }],
                },
            } as unknown as Account;

            const network = getNetwork('btc');

            const result = await getComposeAddressPlaceholder(account, network);

            expect(result).toBe('bc1qChangeAddress');
        });
    });

    describe('ethereum', () => {
        it('returns empty string', async () => {
            const ethereumAccount = {
                networkType: 'ethereum',
                descriptor: asAccountDescriptor('0xEthAddress'),
            } as unknown as Account;

            const result = await getComposeAddressPlaceholder(ethereumAccount, {} as Network);

            expect(result).toBe('');
        });
    });

    describe('cardano', () => {
        it('returns empty string', async () => {
            const cardanoAccount = {
                networkType: 'cardano',
                descriptor: asAccountDescriptor('addr1CardanoAddress'),
            } as unknown as Account;

            const result = await getComposeAddressPlaceholder(cardanoAccount, {} as Network);

            expect(result).toBe('');
        });
    });

    describe.each([
        { networkType: 'solana', descriptor: 'SolanaAddress123' },
        { networkType: 'ripple', descriptor: 'rRippleAddress123' },
        { networkType: 'stellar', descriptor: 'GStellarAddress123' },
    ] as const)('$networkType', ({ networkType, descriptor }) => {
        it('returns account descriptor', async () => {
            const account = {
                networkType,
                descriptor: asAccountDescriptor(descriptor),
            } as unknown as Account;

            const result = await getComposeAddressPlaceholder(account, {} as Network);

            expect(result).toBe(descriptor);
        });
    });

    it('returns empty string for tron (fee uses compose context recipient)', async () => {
        const account = mockWalletAccount({
            symbol: asNetworkSymbol('trx'),
            descriptor: asAccountDescriptor('TTronAddress123'),
        });

        const result = await getComposeAddressPlaceholder(account, {} as Network);

        expect(result).toBe('');
    });
});
