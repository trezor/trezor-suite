import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import {
    type PrecomposedLevels,
    type PrecomposedLevelsCardano,
    type PrecomposedTransaction,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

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

const BTC_INPUTS = {
    account: mockWalletAccount({ symbol: asNetworkSymbol('btc') }),
    amount: '0.1',
    contractAddress: undefined,
    isNetworkReserveEnabled: true,
    isMax: false,
};

const BASE_INPUTS = {
    ...BTC_INPUTS,
    account: mockWalletAccount({ symbol: asNetworkSymbol('base'), formattedBalance: '1' }),
};

describe('getSellFormComposeResult', () => {
    it('uses the normal level when it fits', () => {
        const normal = getFinalLevel('2000');
        const levels: PrecomposedLevels = {
            high: getFinalLevel('3000'),
            normal,
            low: getFinalLevel('1000'),
        };

        expect(getSellFormComposeResult(levels, BTC_INPUTS)).toEqual({
            composed: { selectedFee: 'normal', transaction: normal },
            maxAmount: undefined,
            error: undefined,
            hasFailed: false,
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

        expect(getSellFormComposeResult(levels, BTC_INPUTS).composed).toEqual({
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

        expect(getSellFormComposeResult(levels, BTC_INPUTS).composed).toEqual({
            selectedFee: 'normal',
            transaction: levels.normal,
        });
    });

    it('reports the compose error of the normal level when no level fits', () => {
        expect(
            getSellFormComposeResult({ normal: ERROR_LEVEL, low: ERROR_LEVEL }, BTC_INPUTS),
        ).toEqual({
            composed: undefined,
            maxAmount: undefined,
            error: { type: 'compose', key: 'AMOUNT_IS_NOT_ENOUGH', values: { symbol: 'BTC' } },
            hasFailed: false,
        });
    });

    it('reports a failed compose without an error', () => {
        expect(getSellFormComposeResult(undefined, BTC_INPUTS)).toEqual({
            composed: undefined,
            maxAmount: undefined,
            error: undefined,
            hasFailed: true,
        });
    });

    it('reports the network reserve with the composed fee and keeps the transaction', () => {
        const normal = getFinalLevel('100000000000000');
        const inputs = { ...BASE_INPUTS, amount: '0.9998' };

        expect(getSellFormComposeResult({ normal }, inputs)).toEqual({
            composed: { selectedFee: 'normal', transaction: normal },
            maxAmount: undefined,
            error: { type: 'networkReserve' },
            hasFailed: false,
        });
        expect(
            getSellFormComposeResult({ normal }, { ...inputs, amount: '0.9997' }).error,
        ).toBeUndefined();
    });

    it('reports the network reserve over a compose error and for a failed compose', () => {
        const inputs = { ...BASE_INPUTS, amount: '0.9999' };

        expect(getSellFormComposeResult({ normal: ERROR_LEVEL }, inputs).error).toEqual({
            type: 'networkReserve',
        });
        expect(getSellFormComposeResult(undefined, inputs)).toMatchObject({
            error: { type: 'networkReserve' },
            hasFailed: true,
        });
    });

    it('carries the composed max only in Max', () => {
        const levels: PrecomposedLevels = { normal: getFinalLevel('2000') };

        expect(getSellFormComposeResult(levels, { ...BTC_INPUTS, isMax: true }).maxAmount).toBe(
            '0.5',
        );
        expect(getSellFormComposeResult(levels, BTC_INPUTS).maxAmount).toBeUndefined();
    });

    it('checks the network reserve on the composed max in Max, not on the amount of the form', () => {
        const levels: PrecomposedLevels = { normal: getFinalLevel('2000') };
        const inputs = { ...BASE_INPUTS, amount: '0.9999', isMax: true };

        expect(getSellFormComposeResult(levels, inputs).error).toBeUndefined();
    });
});
