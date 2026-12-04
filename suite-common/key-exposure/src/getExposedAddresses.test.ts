import { testMocks } from '@suite-common/test-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getExposedAddresses } from './getExposedAddresses';
import {
    mockAccountAddress,
    mockAccountUtxo,
    mockKeyExposureAccount,
} from '../mocks/mockKeyExposureAccount';

const SPENT_RECEIVE_ADDRESS = 'bc1qspentreceive';
const UNSPENT_RECEIVE_ADDRESS = 'bc1qunspentreceive';
const SPENT_CHANGE_ADDRESS = 'bc1qspentchange';
const FRESH_CHANGE_ADDRESS = 'bc1qfreshchange';

const addresses = {
    used: [
        mockAccountAddress({
            address: SPENT_RECEIVE_ADDRESS,
            path: "m/84'/0'/0'/0/0",
            sent: '50000',
            received: '100000',
        }),
        mockAccountAddress({
            address: UNSPENT_RECEIVE_ADDRESS,
            path: "m/84'/0'/0'/0/1",
            received: '100000',
            balance: '100000',
        }),
    ],
    unused: [],
    change: [
        mockAccountAddress({
            address: SPENT_CHANGE_ADDRESS,
            path: "m/84'/0'/0'/1/0",
            sent: '20000',
            received: '20000',
        }),
        mockAccountAddress({
            address: FRESH_CHANGE_ADDRESS,
            path: "m/84'/0'/0'/1/1",
            transfers: 0,
        }),
    ],
};

describe(getExposedAddresses.name, () => {
    it('flags only addresses that have been spent from on a hash-protected account', () => {
        const account = mockKeyExposureAccount({ path: "m/84'/0'/0'", addresses });

        expect(getExposedAddresses({ account })).toEqual({
            [SPENT_RECEIVE_ADDRESS]: 'spent-from',
            [SPENT_CHANGE_ADDRESS]: 'spent-from',
        });
    });

    it('does not treat a missing `sent` total as a spend', () => {
        const account = mockKeyExposureAccount({
            addresses: {
                used: [
                    {
                        ...mockAccountAddress({
                            address: UNSPENT_RECEIVE_ADDRESS,
                            path: "m/84'/0'/0'/0/0",
                        }),
                        sent: undefined as unknown as string,
                    },
                ],
                unused: [],
                change: [],
            },
        });

        expect(getExposedAddresses({ account })).toEqual({});
    });

    it('flags an address spent from only in an unconfirmed transaction', () => {
        const account = mockKeyExposureAccount({ addresses });
        const pendingTransaction = testMocks.getWalletTransaction({
            blockHeight: undefined,
            details: {
                vin: [
                    {
                        addresses: [UNSPENT_RECEIVE_ADDRESS],
                        isAddress: true,
                        n: 0,
                    },
                ],
                vout: [],
                size: 100,
                totalInput: '100000',
                totalOutput: '99000',
            },
        });

        expect(getExposedAddresses({ account, pendingTransactions: [pendingTransaction] })).toEqual(
            {
                [SPENT_RECEIVE_ADDRESS]: 'spent-from',
                [SPENT_CHANGE_ADDRESS]: 'spent-from',
                [UNSPENT_RECEIVE_ADDRESS]: 'spent-from',
            },
        );
    });

    it('flags every address that has appeared on chain on a taproot account', () => {
        const account = mockKeyExposureAccount({ path: "m/86'/0'/0'", addresses });

        expect(getExposedAddresses({ account })).toEqual({
            [SPENT_RECEIVE_ADDRESS]: 'key-visible',
            [UNSPENT_RECEIVE_ADDRESS]: 'key-visible',
            [SPENT_CHANGE_ADDRESS]: 'key-visible',
        });
    });

    it('flags a taproot address funded only by an unconfirmed transaction', () => {
        const freshlyFundedAddress = 'bc1pfreshlyfunded';
        const account = mockKeyExposureAccount({
            path: "m/86'/0'/0'",
            addresses: {
                used: [],
                // A funded-but-unconfirmed address still reports zero transfers, so it stays in
                // `unused` until the transaction confirms.
                unused: [
                    mockAccountAddress({
                        address: freshlyFundedAddress,
                        path: "m/86'/0'/0'/0/0",
                        transfers: 0,
                    }),
                ],
                change: [],
            },
            utxo: [
                mockAccountUtxo({
                    address: freshlyFundedAddress,
                    path: "m/86'/0'/0'/0/0",
                    amount: '10000',
                }),
            ],
        });

        expect(getExposedAddresses({ account })).toEqual({
            [freshlyFundedAddress]: 'key-visible',
        });
    });

    it('returns nothing when the address list has not been loaded', () => {
        const account = mockKeyExposureAccount({ addresses: undefined });

        expect(getExposedAddresses({ account })).toEqual({});
    });

    it('returns nothing for an unrecognised derivation path', () => {
        const account = mockKeyExposureAccount({ path: "m/999'/0'/0'", addresses });

        expect(getExposedAddresses({ account })).toEqual({});
    });

    it('returns nothing for an account-based network', () => {
        const account = mockKeyExposureAccount({
            path: "m/44'/60'/0'/0/0",
            symbol: asNetworkSymbol('eth'),
        });

        expect(getExposedAddresses({ account })).toEqual({});
    });
});
