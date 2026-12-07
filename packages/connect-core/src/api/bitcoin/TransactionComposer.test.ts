import {
    type BitcoinNetworkInfo,
    type ComposeUtxo,
    DEFAULT_SORTING_STRATEGY,
} from '@trezor/connect-common';
import { networks } from '@trezor/utxo-lib';

import { createComposer } from './TransactionComposer';

const coinInfo = { network: networks.bitcoin, dustLimit: 546 } as BitcoinNetworkInfo;

const EXPOSED_ADDRESS = 'bc1q-exposed';
const PROTECTED_ADDRESS = 'bc1q-protected';

type MockUtxoParams = {
    vout: number;
    address: string;
    amount: string;
    exposedAddressAmount?: string;
};

const mockUtxo = ({
    vout,
    address,
    amount,
    exposedAddressAmount,
}: MockUtxoParams): ComposeUtxo => ({
    txid: 'a'.repeat(64),
    vout,
    amount,
    address,
    path: "m/84'/0'/0'/0/0",
    blockHeight: 800000,
    confirmations: 10,
    exposedAddressAmount,
});

// The protected utxo alone covers the payment, so without exposure data it is the natural pick.
const utxos = [
    mockUtxo({ vout: 0, address: PROTECTED_ADDRESS, amount: '100000' }),
    mockUtxo({ vout: 1, address: EXPOSED_ADDRESS, amount: '60000', exposedAddressAmount: '61000' }),
    mockUtxo({ vout: 2, address: EXPOSED_ADDRESS, amount: '1000', exposedAddressAmount: '61000' }),
];

const compose = (consolidateSpentAddresses: boolean) =>
    createComposer({
        txType: 'p2wpkh',
        changeAddress: {
            address: 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq',
            path: "m/84'/0'/0'/1/0",
        },
        utxos,
        outputs: [
            {
                type: 'payment',
                address: 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4',
                amount: '40000',
            },
        ],
        coinInfo,
        // 'none' (used for RBF) skips input sorting, and with it the exposure preference.
        sortingStrategy: DEFAULT_SORTING_STRATEGY,
        consolidateSpentAddresses,
    })('1');

const getSpentVouts = (result: ReturnType<typeof compose>) =>
    result.type === 'final' ? result.inputs.map(input => input.vout).sort() : result;

describe(createComposer.name, () => {
    it('spends the exposed address first and sweeps it when asked to consolidate', () => {
        expect(getSpentVouts(compose(true))).toEqual([1, 2]);
    });

    it('still prefers the exposed utxo without consolidating its sibling', () => {
        expect(getSpentVouts(compose(false))).toEqual([1]);
    });
});
