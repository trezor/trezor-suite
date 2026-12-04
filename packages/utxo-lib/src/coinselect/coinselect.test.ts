import { coinselectFixturesErrors } from './__fixtures__/coinselect-errors';
import { coinselectIndexFixture } from './__fixtures__/coinselect-index';
import * as utils from './__fixtures__/test.utils';

import { coinselect } from './index';

describe('coinselect errors', () => {
    coinselectFixturesErrors.forEach(f => {
        it(f.description, () => {
            const inputs = utils.expand(f.inputs, true);
            const outputs = utils.expand(f.outputs, false);

            expect(() =>
                coinselect({
                    txType: 'p2pkh',
                    dustThreshold: f.dustThreshold,
                    feeRate: f.feeRate,
                    inputs,
                    outputs,
                    sendMaxOutputIndex: -1,
                    sortingStrategy: 'bip69',
                }),
            ).toThrow(f.expected);
        });
    });
});

describe('coinselect index', () => {
    coinselectIndexFixture.forEach(f => {
        it(f.description, () => {
            const inputs = utils.expand(f.inputs as any, true);
            const outputs = utils.expand(f.outputs as any, false);
            const expected = utils.addScriptLengthToExpected(f.expected);

            const actual = coinselect({
                txType: 'p2pkh',
                dustThreshold: f.dustThreshold,
                feeRate: f.feeRate,
                inputs,
                outputs,
                sendMaxOutputIndex: -1,
                sortingStrategy: 'bip69',
            });

            expect(utils.serialize(actual)).toEqual(expected);
            if (actual.inputs) {
                const feedback = coinselect({
                    txType: 'p2pkh',
                    dustThreshold: f.dustThreshold,
                    feeRate: f.feeRate,
                    inputs: actual.inputs,
                    outputs: actual.outputs,
                    sendMaxOutputIndex: -1,
                    sortingStrategy: 'bip69',
                });
                expect(utils.serialize(feedback)).toEqual(expected);
            }
        });
    });
});

describe('coinselect consolidateSpentAddresses', () => {
    const makeInput = (i: number, value: bigint, address: string) => ({
        type: 'p2pkh' as const,
        i,
        script: { length: 107 },
        value,
        confirmations: 10,
        address,
    });

    // Two utxos share an address, one sits on its own. The target needs only the first.
    const inputs = () => [
        makeInput(0, 60000n, 'address-shared'),
        makeInput(1, 1000n, 'address-shared'),
        makeInput(2, 50000n, 'address-other'),
    ];

    const outputs = [{ script: { length: 25 }, value: 40000n }];

    const select = (consolidate: boolean) =>
        coinselect({
            txType: 'p2pkh',
            dustThreshold: 546,
            feeRate: 1,
            inputs: inputs(),
            outputs,
            sendMaxOutputIndex: -1,
            sortingStrategy: 'none',
            consolidateSpentAddresses: consolidate,
        });

    it('leaves a sibling behind when consolidation is off', () => {
        const result = select(false);

        expect(result.inputs?.map(input => input.i)).toEqual([0]);
    });

    it('sweeps every utxo of an address it spends from', () => {
        const result = select(true);

        expect(result.inputs?.map(input => input.i).sort()).toEqual([0, 1]);
    });

    it('does not drag in utxos of addresses it never touches', () => {
        const result = select(true);

        expect(result.inputs?.map(input => input.address)).not.toContain('address-other');
    });
});
