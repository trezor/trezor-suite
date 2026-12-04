import { asNetworkSymbol } from '@trezor/network-module-types';

import { getExposedAddresses } from './getExposedAddresses';
import { getKeyExposureSummary } from './getKeyExposureSummary';
import {
    mockAccountAddress,
    mockAccountUtxo,
    mockKeyExposureAccount,
} from '../mocks/mockKeyExposureAccount';

const EXPOSED_ADDRESS = 'bc1qexposed';
const PROTECTED_ADDRESS = 'bc1qprotected';

const addresses = {
    used: [
        mockAccountAddress({ address: EXPOSED_ADDRESS, path: "m/84'/0'/0'/0/0", sent: '50000' }),
        mockAccountAddress({ address: PROTECTED_ADDRESS, path: "m/84'/0'/0'/0/1" }),
    ],
    unused: [],
    change: [],
};

const utxo = [
    mockAccountUtxo({
        address: EXPOSED_ADDRESS,
        path: "m/84'/0'/0'/0/0",
        amount: '10000',
        txid: '1'.repeat(64),
    }),
    mockAccountUtxo({
        address: EXPOSED_ADDRESS,
        path: "m/84'/0'/0'/0/0",
        amount: '20000',
        txid: '2'.repeat(64),
    }),
    mockAccountUtxo({
        address: PROTECTED_ADDRESS,
        path: "m/84'/0'/0'/0/1",
        amount: '30000',
        txid: '3'.repeat(64),
    }),
];

describe(getKeyExposureSummary.name, () => {
    it('splits the balance between exposed and protected addresses', () => {
        const account = mockKeyExposureAccount({ addresses, utxo });

        expect(
            getKeyExposureSummary({ account, exposedAddresses: getExposedAddresses({ account }) }),
        ).toEqual({
            tier: 'hash-protected',
            isAnalysisAvailable: true,
            exposedAmount: '30000',
            protectedAmount: '30000',
            exposedUtxoCount: 2,
            exposedAddressCount: 1,
        });
    });

    it('counts the whole balance as exposed on a taproot account', () => {
        const account = mockKeyExposureAccount({ path: "m/86'/0'/0'", addresses, utxo });

        expect(
            getKeyExposureSummary({ account, exposedAddresses: getExposedAddresses({ account }) }),
        ).toMatchObject({
            tier: 'key-visible',
            exposedAmount: '60000',
            protectedAmount: '0',
            exposedUtxoCount: 3,
            exposedAddressCount: 2,
        });
    });

    it('reports the analysis as unavailable when the address list is missing', () => {
        const account = mockKeyExposureAccount({ utxo });

        expect(
            getKeyExposureSummary({ account, exposedAddresses: getExposedAddresses({ account }) }),
        ).toMatchObject({
            isAnalysisAvailable: false,
            exposedAmount: '0',
            protectedAmount: '60000',
        });
    });

    it('reports the analysis as unavailable when the UTXOs have not been loaded', () => {
        const account = mockKeyExposureAccount({ addresses, utxo: undefined });

        expect(
            getKeyExposureSummary({ account, exposedAddresses: getExposedAddresses({ account }) }),
        ).toMatchObject({
            isAnalysisAvailable: false,
            exposedAmount: '0',
            protectedAmount: '0',
        });
    });

    it('reports the analysis as unavailable for an unrecognised derivation path', () => {
        const account = mockKeyExposureAccount({ path: "m/999'/0'/0'", addresses, utxo });

        expect(
            getKeyExposureSummary({ account, exposedAddresses: getExposedAddresses({ account }) }),
        ).toMatchObject({ tier: 'unknown', isAnalysisAvailable: false });
    });

    it('reports the analysis as unavailable for an account-based network', () => {
        const account = mockKeyExposureAccount({
            path: "m/44'/60'/0'/0/0",
            symbol: asNetworkSymbol('eth'),
        });

        expect(
            getKeyExposureSummary({ account, exposedAddresses: getExposedAddresses({ account }) })
                .isAnalysisAvailable,
        ).toBe(false);
    });
});
