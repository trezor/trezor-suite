import { mockStakingProductDescriptor } from '@suite-common/earn-staking-common/mocks';
import { type NetworkType } from '@suite-common/wallet-config';
import { CARDANO_EVERSTAKE_DREP } from '@suite-common/wallet-constants';
import { mockCardanoStakingAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    getInitialStakeVotingOption,
    isStakingFeeAdjustable,
    toCardanoDrepOption,
    toStakingFormLimits,
    toVotingDelegationOption,
} from './stakingFormUtils';

const eth = asNetworkSymbol('eth');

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

describe('isStakingFeeAdjustable', () => {
    it.each<[NetworkType, boolean]>([
        ['ethereum', true],
        ['solana', true],
        ['cardano', false],
    ])('%s → %s', (networkType, expected) => {
        expect(isStakingFeeAdjustable(networkType)).toBe(expected);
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
