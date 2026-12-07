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

describe('coinselect quantum-aware preference', () => {
    const makeInput = (
        i: number,
        value: bigint,
        address: string,
        extra: { confirmations?: number; own?: boolean; exposedAddressValue?: bigint } = {},
    ) => ({
        type: 'p2pkh' as const,
        i,
        script: { length: 107 },
        value,
        confirmations: 10,
        address,
        ...extra,
    });

    const outputs = [{ script: { length: 25 }, value: 40000n }];

    const select = (
        inputs: ReturnType<typeof makeInput>[],
        sortingStrategy: 'bip69' | 'none' = 'bip69',
    ) =>
        coinselect({
            txType: 'p2pkh',
            dustThreshold: 546,
            feeRate: 1,
            inputs,
            outputs,
            sendMaxOutputIndex: -1,
            sortingStrategy,
            consolidateSpentAddresses: true,
        });

    it('spends an exposed coin even when a protected one matches the target without change', () => {
        const result = select([
            makeInput(0, 40200n, 'address-protected'),
            makeInput(1, 200000n, 'address-exposed', { exposedAddressValue: 200000n }),
        ]);

        expect(result.inputs?.map(input => input.i)).toEqual([1]);
    });

    it.each([
        ['sorting is none', 200000n, 'none' as const],
        ['the exposed amount is zero', 0n, 'bip69' as const],
    ])('keeps the changeless protected match when %s', (_, exposedAddressValue, sorting) => {
        const result = select(
            [
                makeInput(0, 200000n, 'address-exposed', { exposedAddressValue }),
                makeInput(1, 40200n, 'address-protected'),
            ],
            sorting,
        );

        expect(result.inputs?.map(input => input.i)).toEqual([1]);
    });

    it('does not sweep a sibling that costs more to spend than it holds', () => {
        const result = select([
            makeInput(0, 60000n, 'address-shared'),
            makeInput(1, 100n, 'address-shared'),
            makeInput(2, 50000n, 'address-other'),
        ]);

        expect(result.inputs?.map(input => input.i)).toEqual([0]);
    });

    it('does not sweep a sibling that is not confirmed enough to be selected on its own', () => {
        const result = select([
            makeInput(0, 60000n, 'address-shared'),
            makeInput(1, 1000n, 'address-shared', { confirmations: 0, own: false }),
            makeInput(2, 50000n, 'address-other'),
        ]);

        expect(result.inputs?.map(input => input.i)).toEqual([0]);
    });
});
