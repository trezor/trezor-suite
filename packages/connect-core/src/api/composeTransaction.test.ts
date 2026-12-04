import { type ComposeUtxo, asCoinSymbol } from '@trezor/connect-common';

import ComposeTransaction from './composeTransaction';

const EXPOSED_ADDRESS = 'bc1q-exposed';

const mockUtxo = (vout: number, address: string, amount: string): ComposeUtxo => ({
    txid: 'a'.repeat(64),
    vout,
    amount,
    address,
    path: "m/84'/0'/0'/0/0",
    blockHeight: 800000,
    confirmations: 10,
});

// Paying 40000 from the first utxo alone leaves its sibling behind on the same address.
const utxo = [
    mockUtxo(0, EXPOSED_ADDRESS, '60000'),
    mockUtxo(1, EXPOSED_ADDRESS, '1000'),
    mockUtxo(2, 'bc1q-other', '50000'),
];

const compose = (consolidateSpentAddresses: boolean) =>
    new ComposeTransaction({
        payload: {
            method: 'composeTransaction',
            coin: asCoinSymbol('btc'),
            path: "m/84'/0'/0'",
            utxo,
            outputs: [{ address: 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4', amount: '40000' }],
            changeAddress: {
                address: 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq',
                path: "m/84'/0'/0'/1/0",
            },
            feeLevels: [{ feePerUnit: '1' }],
            consolidateSpentAddresses,
        },
    }).run();

const getSpentIndexes = async (consolidateSpentAddresses: boolean) => {
    const [level] = await compose(consolidateSpentAddresses);

    return level?.type === 'final' ? level.inputs.map(input => input.prev_index).sort() : level;
};

describe('composeTransaction consolidateSpentAddresses', () => {
    it('reaches the composer and sweeps the sibling', async () => {
        expect(await getSpentIndexes(true)).toEqual([0, 1]);
    });

    it('leaves the sibling when not asked to consolidate', async () => {
        expect(await getSpentIndexes(false)).toEqual([0]);
    });
});
