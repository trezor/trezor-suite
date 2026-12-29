import {
    type PrecomposedLevels,
    type PrecomposedLevelsCardano,
    type PrecomposedTransaction,
} from '@trezor/network-module-suite-common-types';

import { getSellFormComposeResult } from './sellFormComposeUtils';

const LEVEL_BASE = { totalSpent: '42000', fee: '42000', feePerByte: '2', bytes: 0, inputs: [] };

const getFinalLevel = (fee: string): PrecomposedTransaction => ({
    ...LEVEL_BASE,
    fee,
    type: 'final',
    max: '0.5',
    outputs: [],
    outputsPermutation: [],
});

const ERROR_LEVEL: PrecomposedTransaction = {
    type: 'error',
    error: 'NOT-ENOUGH-FUNDS',
    errorMessage: { id: 'AMOUNT_IS_NOT_ENOUGH', values: { symbol: 'BTC' } },
};

describe('getSellFormComposeResult', () => {
    it('uses the normal level when it fits', () => {
        const normal = getFinalLevel('2000');
        const levels: PrecomposedLevels = {
            high: getFinalLevel('3000'),
            normal,
            low: getFinalLevel('1000'),
        };

        expect(getSellFormComposeResult(levels)).toEqual({
            composed: { selectedFee: 'normal', transaction: normal },
            error: undefined,
        });
    });

    it('falls back to the cheapest passing level when the normal one does not fit', () => {
        const low = getFinalLevel('1000');
        const levels: PrecomposedLevels = {
            high: ERROR_LEVEL,
            normal: ERROR_LEVEL,
            economy: getFinalLevel('1500'),
            low,
        };

        expect(getSellFormComposeResult(levels).composed).toEqual({
            selectedFee: 'low',
            transaction: low,
        });
    });

    it('takes the nonfinal Cardano level as composed', () => {
        const levels: PrecomposedLevelsCardano = {
            normal: {
                type: 'nonfinal',
                fee: '1',
                feePerByte: '0',
                totalSpent: '1',
                bytes: 0,
                max: '0.5',
            },
        };

        expect(getSellFormComposeResult(levels).composed).toEqual({
            selectedFee: 'normal',
            transaction: levels.normal,
        });
    });

    it('reports the compose error of the normal level when no level fits', () => {
        expect(getSellFormComposeResult({ normal: ERROR_LEVEL, low: ERROR_LEVEL })).toEqual({
            composed: undefined,
            error: { type: 'compose', key: 'AMOUNT_IS_NOT_ENOUGH', values: { symbol: 'BTC' } },
        });
    });
});
