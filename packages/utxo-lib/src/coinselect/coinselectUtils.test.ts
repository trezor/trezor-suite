import { type CoinSelectInput } from '../types';
import { getDustAmount, getFee, parseBigInt, sortByScore, sumOrNaN } from './coinselectUtils';

describe('coinselectUtils', () => {
    describe('sortByScore', () => {
        const makeInput = (
            i: number,
            value: bigint,
            exposedAddressValue?: bigint,
        ): CoinSelectInput => ({
            type: 'p2wpkh',
            i,
            script: { length: 25 },
            value,
            confirmations: 10,
            exposedAddressValue,
        });

        it('keeps ordering by score when no input carries key exposure', () => {
            const small = makeInput(0, 1000n);
            const large = makeInput(1, 5000n);

            expect([small, large].sort(sortByScore(1)).map(input => input.i)).toEqual([1, 0]);
        });

        it('spends exposed addresses before protected ones regardless of value', () => {
            const largeProtected = makeInput(0, 100000n);
            const smallExposed = makeInput(1, 1000n, 1000n);

            expect([largeProtected, smallExposed].sort(sortByScore(1)).map(i => i.i)).toEqual([
                1, 0,
            ]);
        });

        it('retires the largest exposed address first', () => {
            const smallExposure = makeInput(0, 5000n, 5000n);
            const largeExposure = makeInput(1, 1000n, 80000n);

            expect([smallExposure, largeExposure].sort(sortByScore(1)).map(i => i.i)).toEqual([
                1, 0,
            ]);
        });
    });

    it('parseBigInt', () => {
        expect(parseBigInt('1')).not.toBeUndefined();
        expect(parseBigInt('1.1')).toBeUndefined();
        expect(parseBigInt('-1')).toBeUndefined();
        expect(parseBigInt('')).toBeUndefined();
        expect(parseBigInt('deadbeef')).toBeUndefined();
        expect(parseBigInt('0x dead beef')).toBeUndefined();
        expect(parseBigInt('1.1')).toBeUndefined();
        expect(parseBigInt()).toBeUndefined();
        // @ts-expect-error invalid arg
        expect(parseBigInt(1)).toBeUndefined();
        // @ts-expect-error invalid arg
        expect(parseBigInt(-1, true)).not.toBeUndefined();
        // @ts-expect-error invalid arg
        expect(parseBigInt(Infinity)).toBeUndefined();
        // @ts-expect-error invalid arg
        expect(parseBigInt(NaN)).toBeUndefined();
        // @ts-expect-error invalid arg
        expect(parseBigInt(1.1)).toBeUndefined();
        // @ts-expect-error invalid arg
        expect(parseBigInt(-1)).toBeUndefined();
        // @ts-expect-error invalid arg
        expect(parseBigInt({})).toBeUndefined();
    });

    it('getBaseFee', () => {
        expect(getFee([], [{ script: { length: 37 } }], 1.33)).toEqual(75);
        expect(getFee([], [{ script: { length: 81 } }], 1)).toEqual(100);
        expect(getFee([], [{ script: { length: 181 } }], 1)).toEqual(200);
        expect(getFee([], [{ script: { length: 181 } }], 1, { baseFee: 1000 })).toEqual(1200);
    });

    it('sumOrNaN short-circuits subsequent items once accumulator becomes undefined', () => {
        expect(sumOrNaN([{}, { value: 10n }])).toBeUndefined();
    });

    it('getDogeFee with no dustThreshold option uses 0 default and adds no dust surcharge', () => {
        // bytes = ceil(224/4) = 56, defaultFee = ceil(1.33 * 56) = 75
        expect(getFee([], [{ script: { length: 37 } }], 1.33, { feePolicy: 'doge' })).toEqual(75);
    });

    it('getDogeFee', () => {
        expect(
            getFee(
                [],
                [
                    { value: 8n, script: { length: 49 } },
                    { value: 7n, script: { length: 50 } },
                ],
                2,
                { feePolicy: 'doge', baseFee: 1000, dustThreshold: 1000 },
            ),
        ).toEqual(3254);
        expect(
            getFee(
                [],
                [
                    { value: 8n, script: { length: 500 } },
                    { value: 7n, script: { length: 472 } },
                ],
                2,
                { feePolicy: 'doge', baseFee: 1000, dustThreshold: 1000 },
            ),
        ).toEqual(5000);
    });

    it('getZcashFee', () => {
        const IN = {
            type: 'p2pkh',
            i: 0,
            value: 1000n,
            confirmations: 0,
            script: { length: 108 },
        } as const;
        const OUT = { script: { length: 25 } };

        expect(getFee([], [], 10, { feePolicy: 'zcash' })).toBe(10000);
        expect(getFee([IN], [OUT], 10, { feePolicy: 'zcash' })).toBe(10000);
        expect(getFee([IN, IN], [OUT], 10, { feePolicy: 'zcash' })).toBe(10000);
        expect(getFee([IN], [OUT, OUT, OUT], 10, { feePolicy: 'zcash' })).toBe(15000);
        expect(getFee([IN], [OUT], 60, { feePolicy: 'zcash' })).toBe(11520); // fee per byte is higher
    });

    it('getDustAmount', () => {
        // NOTE: p2wsh case in intentionally not tested as INPUT_SCRIPT_LENGTH.p2wsh is not quite accurate and waits for the implementation of multisig

        // without explicit dustThreshold and longTermFeeRate
        // with minimum feeRate
        // calculated from inputSize * default dustRelayFeeRate (3)
        expect(getDustAmount(1, { txType: 'p2pkh' })).toEqual(148 * 3);
        expect(getDustAmount(1, { txType: 'p2sh' })).toEqual(91 * 3);
        expect(getDustAmount(1, { txType: 'p2tr' })).toEqual(58 * 3);
        expect(getDustAmount(1, { txType: 'p2wpkh' })).toEqual(68 * 3);

        // with explicit longTermFeeRate higher than default dustRelayFeeRate (3)
        // with feeRate higher than longTermFeeRate
        // without explicit dustThreshold
        // calculated from inputSize * longTermFeeRate
        expect(getDustAmount(10, { txType: 'p2pkh', longTermFeeRate: 5 })).toEqual(148 * 5);
        expect(getDustAmount(10, { txType: 'p2sh', longTermFeeRate: 5 })).toEqual(91 * 5);
        expect(getDustAmount(10, { txType: 'p2tr', longTermFeeRate: 5 })).toEqual(58 * 5);
        expect(getDustAmount(10, { txType: 'p2wpkh', longTermFeeRate: 5 })).toEqual(68 * 5);

        // with explicit longTermFeeRate higher than default dustRelayFeeRate (3)
        // with feeRate lower than longTermFeeRate
        // without explicit dustThreshold
        // calculated from inputSize * longTermFeeRate
        expect(getDustAmount(5, { txType: 'p2pkh', longTermFeeRate: 10 })).toEqual(148 * 5);
        expect(getDustAmount(5, { txType: 'p2sh', longTermFeeRate: 10 })).toEqual(91 * 5);
        expect(getDustAmount(5, { txType: 'p2tr', longTermFeeRate: 10 })).toEqual(58 * 5);
        expect(getDustAmount(5, { txType: 'p2wpkh', longTermFeeRate: 10 })).toEqual(68 * 5);

        // with explicit dustThreshold and longTermFeeRate
        // with feeRate higher than longTermFeeRate
        expect(
            getDustAmount(10, { txType: 'p2pkh', dustThreshold: 546, longTermFeeRate: 5 }),
        ).toEqual(740); // longTermFeeRate makes it higher than dustThreshold
        expect(
            getDustAmount(10, { txType: 'p2sh', dustThreshold: 546, longTermFeeRate: 5 }),
        ).toEqual(546); // dustThreshold is higher than 91 * 5 (455)
        expect(
            getDustAmount(10, { txType: 'p2tr', dustThreshold: 546, longTermFeeRate: 5 }),
        ).toEqual(546); // dustThreshold is higher than 58 * 5 (290)
        expect(
            getDustAmount(10, { txType: 'p2wpkh', dustThreshold: 546, longTermFeeRate: 5 }),
        ).toEqual(546); // dustThreshold is higher than 68 * 5 (340)

        // DOGE with high dustThreshold
        expect(
            getDustAmount(1000, { txType: 'p2pkh', dustThreshold: 100000000, longTermFeeRate: 5 }),
        ).toEqual(100000000); // dustThreshold is really high
    });
});
