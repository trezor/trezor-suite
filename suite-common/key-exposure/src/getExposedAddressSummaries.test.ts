import { getExposedAddressSummaries } from './getExposedAddressSummaries';
import { getExposedAddresses } from './getExposedAddresses';
import {
    mockAccountAddress,
    mockAccountUtxo,
    mockKeyExposureAccount,
} from '../mocks/mockKeyExposureAccount';

const SMALL_EXPOSED_ADDRESS = 'bc1qexposedsmall';
const LARGE_EXPOSED_ADDRESS = 'bc1qexposedlarge';
const PROTECTED_ADDRESS = 'bc1qprotected';

const addresses = {
    used: [
        mockAccountAddress({
            address: SMALL_EXPOSED_ADDRESS,
            path: "m/84'/0'/0'/0/0",
            sent: '1',
        }),
        mockAccountAddress({
            address: LARGE_EXPOSED_ADDRESS,
            path: "m/84'/0'/0'/0/1",
            sent: '1',
        }),
        mockAccountAddress({ address: PROTECTED_ADDRESS, path: "m/84'/0'/0'/0/2" }),
    ],
    unused: [],
    change: [],
};

describe(getExposedAddressSummaries.name, () => {
    it('groups exposed UTXOs by address, largest holding first', () => {
        const account = mockKeyExposureAccount({
            addresses,
            utxo: [
                mockAccountUtxo({
                    address: SMALL_EXPOSED_ADDRESS,
                    path: "m/84'/0'/0'/0/0",
                    amount: '10000',
                    txid: '1'.repeat(64),
                }),
                mockAccountUtxo({
                    address: LARGE_EXPOSED_ADDRESS,
                    path: "m/84'/0'/0'/0/1",
                    amount: '20000',
                    txid: '2'.repeat(64),
                }),
                mockAccountUtxo({
                    address: LARGE_EXPOSED_ADDRESS,
                    path: "m/84'/0'/0'/0/1",
                    amount: '5000',
                    txid: '3'.repeat(64),
                }),
                mockAccountUtxo({
                    address: PROTECTED_ADDRESS,
                    path: "m/84'/0'/0'/0/2",
                    amount: '90000',
                    txid: '4'.repeat(64),
                }),
            ],
        });

        expect(
            getExposedAddressSummaries({
                account,
                exposedAddresses: getExposedAddresses({ account }),
            }),
        ).toEqual([
            {
                address: LARGE_EXPOSED_ADDRESS,
                path: "m/84'/0'/0'/0/1",
                exposure: 'spent-from',
                amount: '25000',
                utxoCount: 2,
            },
            {
                address: SMALL_EXPOSED_ADDRESS,
                path: "m/84'/0'/0'/0/0",
                exposure: 'spent-from',
                amount: '10000',
                utxoCount: 1,
            },
        ]);
    });

    it('leaves out exposed addresses that no longer hold coins', () => {
        const account = mockKeyExposureAccount({ addresses, utxo: [] });

        expect(
            getExposedAddressSummaries({
                account,
                exposedAddresses: getExposedAddresses({ account }),
            }),
        ).toEqual([]);
    });
});
