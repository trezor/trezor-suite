import { testMocks } from '@suite-common/test-utils';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { findTransactionCounterpartyAccount } from './findTransactionCounterpartyAccount';

const FIRST_ADDRESS = '0x73d0385F4d8E00C5e6504C6030F47BF6212736A8';
const SECOND_ADDRESS = '0x3f5CE5FBFe3E9af3971dD833D26bA9b5C936f0bE';
const FOREIGN_ADDRESS = '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045';

const ethSymbol = asNetworkSymbol('eth');

const firstAccount = mockWalletAccount({
    symbol: ethSymbol,
    descriptor: asAccountDescriptor(FIRST_ADDRESS),
    index: 0,
});
const secondAccount = mockWalletAccount({
    symbol: ethSymbol,
    descriptor: asAccountDescriptor(SECOND_ADDRESS),
    index: 1,
});
const accounts = [firstAccount, secondAccount];

const getTransfer = (from: string, to: string) =>
    testMocks.getWalletTransaction({
        symbol: ethSymbol,
        targets: [{ n: 0, addresses: [to], isAddress: true, amount: '1' }],
        details: {
            vin: [{ n: 0, addresses: [from], isAddress: true }],
            vout: [{ n: 0, addresses: [to], isAddress: true }],
            size: 0,
            totalInput: '0',
            totalOutput: '0',
        },
    });

describe(findTransactionCounterpartyAccount.name, () => {
    it('names the account a transfer was sent to', () => {
        expect(
            findTransactionCounterpartyAccount({
                transaction: getTransfer(FIRST_ADDRESS, SECOND_ADDRESS),
                kind: 'sent',
                accountKey: firstAccount.key,
                accounts,
            }),
        ).toEqual({ direction: 'to', account: secondAccount });
    });

    it('names the account a transfer was received from', () => {
        expect(
            findTransactionCounterpartyAccount({
                transaction: getTransfer(FIRST_ADDRESS, SECOND_ADDRESS),
                kind: 'received',
                accountKey: secondAccount.key,
                accounts,
            }),
        ).toEqual({ direction: 'from', account: firstAccount });
    });

    it('names the account a token was sent to', () => {
        expect(
            findTransactionCounterpartyAccount({
                transaction: {
                    ...getTransfer(FIRST_ADDRESS, FOREIGN_ADDRESS),
                    tokens: [
                        {
                            type: 'sent',
                            standard: 'ERC20',
                            contract: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
                            symbol: 'USDC',
                            decimals: 6,
                            amount: '250000000',
                            from: FIRST_ADDRESS,
                            to: SECOND_ADDRESS,
                        },
                    ],
                },
                kind: 'sent',
                accountKey: firstAccount.key,
                accounts,
            }),
        ).toEqual({ direction: 'to', account: secondAccount });
    });

    it('has no account to name when the other side is not one of the accounts', () => {
        expect(
            findTransactionCounterpartyAccount({
                transaction: getTransfer(FIRST_ADDRESS, FOREIGN_ADDRESS),
                kind: 'sent',
                accountKey: firstAccount.key,
                accounts,
            }),
        ).toBeUndefined();
        expect(
            findTransactionCounterpartyAccount({
                transaction: getTransfer(FOREIGN_ADDRESS, FIRST_ADDRESS),
                kind: 'received',
                accountKey: firstAccount.key,
                accounts,
            }),
        ).toBeUndefined();
    });

    it('names no account for a transaction that is not a plain transfer', () => {
        expect(
            findTransactionCounterpartyAccount({
                transaction: getTransfer(FIRST_ADDRESS, SECOND_ADDRESS),
                kind: 'swap',
                accountKey: firstAccount.key,
                accounts,
            }),
        ).toBeUndefined();
    });
});
