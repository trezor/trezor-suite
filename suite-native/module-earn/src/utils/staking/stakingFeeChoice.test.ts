import { type FormState } from '@suite-common/wallet-types';

import { EMPTY_STAKING_FEE_DRAFT, getStakingFeeChoice } from './stakingFeeChoice';

const ethereum = { networkType: 'ethereum', isEip1559: true } as const;

const customDraft: FormState = {
    ...EMPTY_STAKING_FEE_DRAFT,
    selectedFee: 'custom',
    feePerUnit: '20',
    feeLimit: '250000',
    maxFeePerGas: '25',
    maxPriorityFeePerGas: '2',
};

describe('getStakingFeeChoice', () => {
    it('is the normal level until the selector holds a choice', () => {
        expect(getStakingFeeChoice({ feeDraft: undefined, ...ethereum })).toEqual({
            feeLevel: 'normal',
            customFee: undefined,
        });
        expect(getStakingFeeChoice({ feeDraft: EMPTY_STAKING_FEE_DRAFT, ...ethereum })).toEqual({
            feeLevel: 'normal',
            customFee: undefined,
        });
    });

    it('is the level picked in the selector', () => {
        const feeDraft: FormState = { ...EMPTY_STAKING_FEE_DRAFT, selectedFee: 'high' };

        expect(getStakingFeeChoice({ feeDraft, ...ethereum }).feeLevel).toBe('high');
    });

    it('is the normal level for a level staking never prices', () => {
        const feeDraft: FormState = { ...EMPTY_STAKING_FEE_DRAFT, selectedFee: 'economy' };

        expect(getStakingFeeChoice({ feeDraft, ...ethereum }).feeLevel).toBe('normal');
    });

    it('carries the custom fee the selector confirmed', () => {
        expect(getStakingFeeChoice({ feeDraft: customDraft, ...ethereum })).toEqual({
            feeLevel: 'custom',
            customFee: {
                feePerUnit: '20',
                feeLimit: '250000',
                maxFeePerGas: '25',
                maxPriorityFeePerGas: '2',
            },
        });
    });

    it('keeps the rates of a level the user moved on from out of the engine', () => {
        const feeDraft: FormState = { ...customDraft, selectedFee: 'normal' };

        expect(getStakingFeeChoice({ feeDraft, ...ethereum }).customFee).toBeUndefined();
    });
});
