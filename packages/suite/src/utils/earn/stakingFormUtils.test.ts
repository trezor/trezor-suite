import { stakingAmountSchema } from '@suite-common/earn-staking-common';
import { mockStakingProductDescriptor } from '@suite-common/earn-staking-common/mocks';
import { type NetworkType } from '@suite-common/wallet-config';
import { CARDANO_EVERSTAKE_DREP } from '@suite-common/wallet-constants';
import { mockCardanoStakingAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    getInitialStakeVotingOption,
    isStakingAmountInBounds,
    isStakingFeeAdjustable,
    toCardanoDrepOption,
    toStakingCustomFee,
    toStakingFormAmount,
    toStakingFormLimits,
    toVotingDelegationOption,
} from './stakingFormUtils';

const eth = asNetworkSymbol('eth');
const sol = asNetworkSymbol('sol');

describe('toStakingFormAmount', () => {
    it('reads the amount of the input in the smallest unit of the network', () => {
        expect(toStakingFormAmount('1.5', eth)).toBe('1500000000000000000');
        expect(toStakingFormAmount('0.000000001', sol)).toBe('1');
    });

    it.each(['', '0', '-1', 'abc', '1.', '.', '1e3'])(
        'reads no amount from the input "%s"',
        value => {
            expect(toStakingFormAmount(value, eth)).toBeNull();
        },
    );

    it('reads no amount from an input the form has not set', () => {
        expect(toStakingFormAmount(undefined, eth)).toBeNull();
    });

    it('reads no amount finer than the smallest unit', () => {
        expect(toStakingFormAmount('0.0000000001', sol)).toBeNull();
    });
});

describe('toStakingFormLimits', () => {
    it('gives the product limits in the unit the form shows', () => {
        const { limits } = mockStakingProductDescriptor();

        const formLimits = toStakingFormLimits(limits, eth);

        expect({
            min: formLimits.MIN_AMOUNT_FOR_STAKING.toFixed(),
            max: formLimits.MAX_AMOUNT_FOR_STAKING.toFixed(),
            withdrawals: formLimits.MIN_FOR_WITHDRAWALS.toFixed(),
            feeBuffer: formLimits.MIN_BALANCE_FOR_FEE_BUFFER.toFixed(),
            minBalance: formLimits.MIN_BALANCE_FOR_STAKING.toFixed(),
        }).toEqual({
            min: '0.1',
            max: '1000',
            withdrawals: '0.01',
            feeBuffer: '0.01',
            minBalance: '0.11',
        });
    });
});

describe('isStakingAmountInBounds', () => {
    const bounds = { min: stakingAmountSchema.parse('10'), max: stakingAmountSchema.parse('100') };

    it.each(['10', '55', '100'])('takes %s, within the bounds or on them', amount => {
        expect(isStakingAmountInBounds(stakingAmountSchema.parse(amount), bounds)).toBe(true);
    });

    it.each(['9', '101'])('refuses %s, outside the bounds', amount => {
        expect(isStakingAmountInBounds(stakingAmountSchema.parse(amount), bounds)).toBe(false);
    });

    it('refuses a missing amount, and any amount while the product gives no bounds', () => {
        expect(isStakingAmountInBounds(null, bounds)).toBe(false);
        expect(isStakingAmountInBounds(stakingAmountSchema.parse('55'), null)).toBe(false);
    });
});

describe('isStakingFeeAdjustable', () => {
    it.each<[NetworkType, boolean]>([
        ['ethereum', true],
        ['solana', true],
        ['cardano', false],
    ])('%s → %s', (networkType, expected) => {
        expect(isStakingFeeAdjustable(networkType)).toBe(expected);
    });
});

describe('toStakingCustomFee', () => {
    const noFee = { feePerUnit: '', feeLimit: '', maxFeePerGas: '', maxPriorityFeePerGas: '' };
    const gasPriceFee = {
        ...noFee,
        selectedFee: 'custom',
        feePerUnit: '20',
        feeLimit: '250000',
        networkType: 'ethereum',
        isEip1559: false,
    } as const;
    const eip1559Fee = {
        ...gasPriceFee,
        maxFeePerGas: '25',
        maxPriorityFeePerGas: '2',
        isEip1559: true,
    } as const;

    it('has no custom fee at another level or before a rate is entered', () => {
        expect(toStakingCustomFee({ ...gasPriceFee, selectedFee: 'normal' })).toBeUndefined();
        expect(toStakingCustomFee({ ...gasPriceFee, feePerUnit: '' })).toBeUndefined();
    });

    it('takes the gas price with the gas limit', () => {
        expect(toStakingCustomFee(gasPriceFee)).toEqual({ feePerUnit: '20', feeLimit: '250000' });
    });

    it('takes the EIP-1559 pair with the gas limit', () => {
        expect(toStakingCustomFee(eip1559Fee)).toEqual({
            feePerUnit: '20',
            feeLimit: '250000',
            maxFeePerGas: '25',
            maxPriorityFeePerGas: '2',
        });
    });

    it.each(['feeLimit', 'maxFeePerGas', 'maxPriorityFeePerGas'] as const)(
        'has no custom fee while the %s the form requires is empty',
        field => {
            expect(toStakingCustomFee({ ...eip1559Fee, [field]: '' })).toBeUndefined();
        },
    );

    it('leaves the EIP-1559 fields out where the form asks for a gas price', () => {
        expect(toStakingCustomFee({ ...eip1559Fee, isEip1559: false })).toEqual({
            feePerUnit: '20',
            feeLimit: '250000',
        });
    });

    it('takes the rate alone on a network without a gas limit', () => {
        expect(
            toStakingCustomFee({
                ...noFee,
                selectedFee: 'custom',
                feePerUnit: '20',
                networkType: 'bitcoin',
                isEip1559: false,
            }),
        ).toEqual({ feePerUnit: '20' });
    });
});

describe('toCardanoDrepOption', () => {
    it('keeps the current vote', () => {
        expect(toCardanoDrepOption({ type: 'current' })).toEqual({ kind: 'current' });
    });

    it('names the predefined votes and the Everstake DRep by their ids', () => {
        expect(toCardanoDrepOption({ type: 'abstain' })).toEqual({
            kind: 'drep',
            drepId: 'drep_always_abstain',
        });
        expect(toCardanoDrepOption({ type: 'no_confidence' })).toEqual({
            kind: 'drep',
            drepId: 'drep_always_no_confidence',
        });
        expect(toCardanoDrepOption({ type: 'everstake' })).toEqual({
            kind: 'drep',
            drepId: CARDANO_EVERSTAKE_DREP.bech32,
        });
    });

    it('takes a DRep id of the user once it is a valid one', () => {
        expect(
            toCardanoDrepOption({ type: 'another_drep', drepId: CARDANO_EVERSTAKE_DREP.bech32 }),
        ).toEqual({ kind: 'drep', drepId: CARDANO_EVERSTAKE_DREP.bech32 });
        expect(toCardanoDrepOption({ type: 'another_drep', drepId: 'drep1abc' })).toBeNull();
    });
});

describe('toVotingDelegationOption', () => {
    it('reads the choice back from the drep option of a plan', () => {
        expect(toVotingDelegationOption('current')).toEqual({ type: 'current' });
        expect(toVotingDelegationOption('drep_always_abstain')).toEqual({ type: 'abstain' });
        expect(toVotingDelegationOption('drep_always_no_confidence')).toEqual({
            type: 'no_confidence',
        });
        expect(toVotingDelegationOption(CARDANO_EVERSTAKE_DREP.bech32)).toEqual({
            type: 'everstake',
        });
        expect(toVotingDelegationOption('drep1abc')).toEqual({
            type: 'another_drep',
            drepId: 'drep1abc',
        });
    });
});

describe('getInitialStakeVotingOption', () => {
    it('keeps the vote a delegated key already has', () => {
        expect(getInitialStakeVotingOption(mockCardanoStakingAccount('everstake'))).toEqual({
            type: 'current',
        });
    });

    it('abstains for a key without a vote', () => {
        expect(getInitialStakeVotingOption(mockCardanoStakingAccount('notDelegated'))).toEqual({
            type: 'abstain',
        });
        expect(
            getInitialStakeVotingOption(mockCardanoStakingAccount('everstakeMissingDrep')),
        ).toEqual({ type: 'abstain' });
    });

    it('resets the vote of a key that leaves the FiveBinaries pool', () => {
        expect(getInitialStakeVotingOption(mockCardanoStakingAccount('fiveBinaries'))).toEqual({
            type: 'abstain',
        });
    });
});
