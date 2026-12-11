import { type AccountKey } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    getReceiveAccountKey,
    getReceiveAddress,
    getReceiveExtraField,
} from './receiveSelectionUtils';

const btcSymbol = asNetworkSymbol('btc');

const createAddress = (address: string) => ({
    address,
    path: "m/84'/0'/0'/0/0",
    transfers: 0,
    balance: '0',
    sent: '0',
    received: '0',
});

const firstAccount = mockWalletAccount({
    symbol: btcSymbol,
    descriptor: asAccountDescriptor('btcFirst'),
    index: 0,
    addresses: {
        change: [],
        used: [createAddress('bc1qused')],
        unused: [createAddress('bc1qunused')],
    },
});
const secondAccount = mockWalletAccount({
    symbol: btcSymbol,
    descriptor: asAccountDescriptor('btcSecond'),
    index: 1,
});
const receiveAccounts = [firstAccount, secondAccount];

describe(getReceiveAccountKey.name, () => {
    it('returns no account for an external address', () => {
        expect(
            getReceiveAccountKey({
                receive: { type: 'external', address: 'rExternal' },
                receiveAccounts,
                walletSelectedAccountKey: secondAccount.key,
            }),
        ).toBeUndefined();
    });

    it('prefers the chosen account over the other candidates', () => {
        expect(
            getReceiveAccountKey({
                receive: { type: 'account', accountKey: secondAccount.key },
                receiveAccounts,
                walletSelectedAccountKey: firstAccount.key,
            }),
        ).toBe(secondAccount.key);
    });

    it('falls back to the preselection when nothing is chosen', () => {
        expect(
            getReceiveAccountKey({
                receive: undefined,
                receiveAccounts,
                walletSelectedAccountKey: secondAccount.key,
            }),
        ).toBe(secondAccount.key);
    });

    it('prefers the account of the last trade over the wallet selection', () => {
        expect(
            getReceiveAccountKey({
                receive: undefined,
                receiveAccounts,
                persistedAccountKey: secondAccount.key,
                walletSelectedAccountKey: firstAccount.key,
            }),
        ).toBe(secondAccount.key);
    });
});

describe(getReceiveAddress.name, () => {
    it('returns the external address', () => {
        expect(
            getReceiveAddress({
                receive: { type: 'external', address: 'rExternal' },
                receiveAccount: null,
                canUseExternalAddress: true,
            }),
        ).toBe('rExternal');
    });

    it('returns no external address when the quote forbids it', () => {
        expect(
            getReceiveAddress({
                receive: { type: 'external', address: 'rExternal' },
                receiveAccount: null,
                canUseExternalAddress: false,
            }),
        ).toBeUndefined();
    });

    it('returns the address chosen in the receive account', () => {
        expect(
            getReceiveAddress({
                receive: { type: 'account', accountKey: firstAccount.key, address: 'bc1qused' },
                receiveAccount: firstAccount,
                canUseExternalAddress: true,
            }),
        ).toBe('bc1qused');
    });

    it('returns the first unused address when no address of the account is chosen', () => {
        expect(
            getReceiveAddress({
                receive: undefined,
                receiveAccount: firstAccount,
                canUseExternalAddress: true,
            }),
        ).toBe('bc1qunused');
        expect(
            getReceiveAddress({
                receive: {
                    type: 'account',
                    accountKey: 'other-account' as AccountKey,
                    address: 'bc1qused',
                },
                receiveAccount: firstAccount,
                canUseExternalAddress: true,
            }),
        ).toBe('bc1qunused');
    });

    it('ignores a chosen address that does not belong to the account', () => {
        expect(
            getReceiveAddress({
                receive: { type: 'account', accountKey: firstAccount.key, address: 'bc1qforeign' },
                receiveAccount: firstAccount,
                canUseExternalAddress: true,
            }),
        ).toBe('bc1qunused');
    });

    it('returns no address without a receive account', () => {
        expect(
            getReceiveAddress({
                receive: undefined,
                receiveAccount: null,
                canUseExternalAddress: true,
            }),
        ).toBeUndefined();
    });
});

describe(getReceiveExtraField.name, () => {
    it('returns the extra field of an external address only', () => {
        expect(
            getReceiveExtraField({ type: 'external', address: 'rExternal', extraField: '123' }),
        ).toBe('123');
        expect(getReceiveExtraField({ type: 'account', accountKey: firstAccount.key })).toBe(
            undefined,
        );
    });
});
