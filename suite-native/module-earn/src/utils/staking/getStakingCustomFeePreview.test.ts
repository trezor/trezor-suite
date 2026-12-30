import { type FeeLevel } from '@trezor/connect';
import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';

import { getStakingCustomFeePreview } from './getStakingCustomFeePreview';

// A stake of 1 ETH priced at 20 gwei for 250 000 gas.
const pricedLevel: PrecomposedTransactionFinal = {
    type: 'final',
    fee: '5000000000000000',
    totalSpent: '1005000000000000000',
    feePerByte: '20',
    feeLimit: '250000',
    estimatedFeeLimit: '250000',
    bytes: 0,
    inputs: [],
    outputs: [],
    outputsPermutation: [],
};

const customFeeLevel: FeeLevel = {
    label: 'custom',
    blocks: -1,
    feePerUnit: '30',
    feeLimit: '300000',
};

const availableBalance = '2000000000000000000';

describe('getStakingCustomFeePreview', () => {
    it('prices the gas limit at the gas price the user typed', () => {
        const preview = getStakingCustomFeePreview({
            pricedLevel,
            customFeeLevel,
            availableBalance,
        });

        expect(preview).toMatchObject({
            type: 'final',
            fee: '9000000000000000',
            totalSpent: '1009000000000000000',
            feePerByte: '30',
            feeLimit: '300000',
        });
    });

    it('prices an EIP-1559 fee at the most the user lets it cost', () => {
        const preview = getStakingCustomFeePreview({
            pricedLevel,
            customFeeLevel: { ...customFeeLevel, maxFeePerGas: '40', maxPriorityFeePerGas: '2' },
            availableBalance,
        });

        expect(preview).toMatchObject({
            fee: '12000000000000000',
            maxFeePerGas: '40',
            maxPriorityFeePerGas: '2',
        });
    });

    it('keeps the limit the engine estimated, which the selector holds a lower one against', () => {
        const preview = getStakingCustomFeePreview({
            pricedLevel,
            customFeeLevel,
            availableBalance,
        });

        expect(preview).toMatchObject({ estimatedFeeLimit: '250000' });
    });

    it('prices the estimated limit until the user types one', () => {
        const preview = getStakingCustomFeePreview({
            pricedLevel,
            customFeeLevel: { ...customFeeLevel, feeLimit: undefined },
            availableBalance,
        });

        expect(preview).toMatchObject({ fee: '7500000000000000', feeLimit: '250000' });
    });

    it('says when the balance cannot pay the fee on top of what the operation spends', () => {
        const preview = getStakingCustomFeePreview({
            pricedLevel,
            customFeeLevel,
            availableBalance: '1008000000000000000',
        });

        expect(preview).toEqual({ type: 'error', error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE' });
    });

    it('has nothing to preview before the engine priced the transaction', () => {
        expect(
            getStakingCustomFeePreview({
                pricedLevel: undefined,
                customFeeLevel,
                availableBalance,
            }),
        ).toBeUndefined();
        expect(
            getStakingCustomFeePreview({
                pricedLevel: { type: 'error', error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE' },
                customFeeLevel,
                availableBalance,
            }),
        ).toBeUndefined();
    });
});
