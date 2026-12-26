import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { type FormState } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getTransactionReviewTotal } from './transactionReviewTotal';

const device = mockSuiteDevice(undefined, {
    major_version: 2,
    minor_version: 12,
    patch_version: 4,
});

const precomposedTx: PrecomposedTransactionFinal = {
    type: 'final',
    fee: '1000',
    feePerByte: '1',
    totalSpent: '101000',
    bytes: 0,
    inputs: [],
    outputs: [{ address: 'address', amount: '100000' }],
    outputsPermutation: [0],
};

const precomposedForm: FormState = {
    outputs: [],
    feePerUnit: '1',
    feeLimit: '21000',
    options: [],
    isCoinControlEnabled: false,
    hasCoinControlBeenOpened: false,
    selectedUtxos: [],
};

const getTotal = (symbol: string, form: Partial<FormState> = {}) =>
    getTransactionReviewTotal({
        account: mockWalletAccount({ symbol: asNetworkSymbol(symbol) }),
        device,
        precomposedTx,
        precomposedForm: { ...precomposedForm, ...form },
    });

describe('getTransactionReviewTotal', () => {
    it('sums up a bitcoin payment as the total with the fee it includes', () => {
        expect(getTotal('btc')).toEqual({
            title: 'totalIncludingFee',
            lines: [
                { id: 'total', kind: 'totalAmount', value: '101000', token: undefined },
                { id: 'fee', kind: 'includingFee', value: '1000' },
            ],
        });
    });

    it('sums up an ethereum payment as the amount without the fee and the maximum fee', () => {
        expect(getTotal('eth')?.lines).toEqual([
            { id: 'amount', kind: 'amount', value: '100000', token: undefined },
            { id: 'fee', kind: 'maxFee', value: '1000', token: undefined },
        ]);
    });

    it('lists the fee alone for a trade the device reviews as a payment request', () => {
        const trading: FormState['trading'] = { activeSection: 'sell', isSlip24Active: true };

        expect(getTotal('btc', { trading })).toEqual({
            title: 'summary',
            lines: [{ id: 'fee', kind: 'fee', value: '1000' }],
        });
        expect(getTotal('eth', { trading })?.lines).toEqual([
            { id: 'fee', kind: 'maxFee', value: '1000' },
        ]);
    });

    it('sums up Tron staking for a resource, and nothing else on Tron', () => {
        expect(getTotal('trx', { tronStaking: { kind: 'freeze', resource: 'energy' } })).toEqual({
            title: 'summary',
            lines: [
                { id: 'amount', kind: 'amount', value: '100000' },
                { id: 'resource', kind: 'tronResource', resource: 'energy' },
            ],
        });
        expect(getTotal('trx')).toBeUndefined();
        expect(getTotal('trx', { tronStaking: { kind: 'withdraw' } })).toBeUndefined();
    });
});
