import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    getPreferredReceiveAccountKey,
    getReceiveAccountPreselection,
} from './receiveAccountUtils';

const ethSymbol = asNetworkSymbol('eth');
const btcSymbol = asNetworkSymbol('btc');

const btcUnusedAddress = 'bc1qfcjv620stvtzjeelg26ncgww8ks49zy8lracjz';

const btcAccount = mockWalletAccount({
    symbol: btcSymbol,
    descriptor: asAccountDescriptor('btcDescriptor'),
    addresses: {
        change: [],
        used: [],
        unused: [
            {
                address: btcUnusedAddress,
                path: "m/84'/0'/0'/0/0",
                transfers: 0,
                balance: '0',
                sent: '0',
                received: '0',
            },
        ],
    },
});

const ethAccount = mockWalletAccount({
    symbol: ethSymbol,
    descriptor: asAccountDescriptor('0x0000000000000000000000000000000000000001'),
});

describe('getReceiveAccountPreselection', () => {
    it('returns null when there are no accounts', () => {
        expect(
            getReceiveAccountPreselection({ receiveAssetNetworkSymbol: btcSymbol, accounts: [] }),
        ).toBeNull();
    });

    it('returns the send account key when send account has the receive symbol', () => {
        const sendAccount = mockWalletAccount({
            symbol: ethSymbol,
            descriptor: asAccountDescriptor('ethSendDescriptor'),
        });

        expect(
            getReceiveAccountPreselection({
                receiveAssetNetworkSymbol: ethSymbol,
                accounts: [ethAccount],
                sendAccount,
            }),
        ).toEqual({
            accountKey: sendAccount.key,
            address: sendAccount.descriptor,
        });
    });

    it('returns the first unused address for non-account-based networks', () => {
        expect(
            getReceiveAccountPreselection({
                receiveAssetNetworkSymbol: btcSymbol,
                accounts: [btcAccount],
            }),
        ).toEqual({
            accountKey: btcAccount.key,
            address: btcUnusedAddress,
        });
    });
});

describe(getPreferredReceiveAccountKey.name, () => {
    const firstBtcAccount = mockWalletAccount({
        symbol: btcSymbol,
        descriptor: asAccountDescriptor('btcFirst'),
        index: 0,
    });
    const secondBtcAccount = mockWalletAccount({
        symbol: btcSymbol,
        descriptor: asAccountDescriptor('btcSecond'),
        index: 1,
    });
    const thirdBtcAccount = mockWalletAccount({
        symbol: btcSymbol,
        descriptor: asAccountDescriptor('btcThird'),
        index: 2,
    });
    const receiveAccounts = [firstBtcAccount, secondBtcAccount, thirdBtcAccount];

    it('returns undefined when there are no receive accounts', () => {
        expect(
            getPreferredReceiveAccountKey({
                receiveAccounts: [],
                chosenAccountKey: firstBtcAccount.key,
            }),
        ).toBeUndefined();
    });

    it('prefers the account chosen in the form over every other candidate', () => {
        expect(
            getPreferredReceiveAccountKey({
                receiveAccounts,
                chosenAccountKey: thirdBtcAccount.key,
                persistedAccountKey: secondBtcAccount.key,
                walletSelectedAccountKey: firstBtcAccount.key,
            }),
        ).toBe(thirdBtcAccount.key);
    });

    it('falls back to the persisted account, then to the wallet selected account', () => {
        expect(
            getPreferredReceiveAccountKey({
                receiveAccounts,
                persistedAccountKey: secondBtcAccount.key,
                walletSelectedAccountKey: thirdBtcAccount.key,
            }),
        ).toBe(secondBtcAccount.key);

        expect(
            getPreferredReceiveAccountKey({
                receiveAccounts,
                walletSelectedAccountKey: thirdBtcAccount.key,
            }),
        ).toBe(thirdBtcAccount.key);
    });

    it('skips a chosen account that is not among the receive accounts', () => {
        expect(
            getPreferredReceiveAccountKey({
                receiveAccounts,
                chosenAccountKey: ethAccount.key,
                walletSelectedAccountKey: secondBtcAccount.key,
            }),
        ).toBe(secondBtcAccount.key);
    });

    it('ignores the wallet selected account when a persisted account is set but not available', () => {
        expect(
            getPreferredReceiveAccountKey({
                receiveAccounts,
                persistedAccountKey: ethAccount.key,
                walletSelectedAccountKey: secondBtcAccount.key,
            }),
        ).toBe(firstBtcAccount.key);
    });

    it('returns the first receive account when no candidate matches', () => {
        expect(getPreferredReceiveAccountKey({ receiveAccounts })).toBe(firstBtcAccount.key);
    });

    it('skips other accounts of the send account network in the first account fallback', () => {
        const sendAccount = mockWalletAccount({
            symbol: btcSymbol,
            descriptor: asAccountDescriptor('btcSend'),
            index: 5,
        });

        expect(
            getPreferredReceiveAccountKey({
                receiveAccounts: [...receiveAccounts, sendAccount],
                sendAccount,
            }),
        ).toBe(sendAccount.key);
    });
});
