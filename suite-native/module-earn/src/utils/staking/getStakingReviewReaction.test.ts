import { type StakingEngineRejection, type StakingStepError } from '@suite-common/earn-staking';

import { getStakingBroadcastReaction, getStakingSigningReaction } from './getStakingReviewReaction';

const signFailure = (code: string | null, isAccountStale = false): StakingStepError => ({
    kind: 'sign-failed',
    code,
    ...(isAccountStale ? { isAccountStale: true } : {}),
});

const react = (
    rejection: StakingEngineRejection,
    stepError: StakingStepError | null = null,
    isCancelRequested = false,
) => getStakingSigningReaction({ rejection, stepError, isCancelRequested });

describe('getStakingSigningReaction', () => {
    it.each(['step-expired', 'attempt-superseded', 'session-replaced', 'step-not-ready'] as const)(
        'says nothing about %s, which the timer or a newer quote speaks for',
        rejection => {
            expect(react(rejection)).toBe('none');
        },
    );

    it('leaves the review when the user cancels on the device', () => {
        expect(react('cancelled')).toBe('popScreen');
    });

    it('says nothing about a signing the review cancelled itself', () => {
        expect(react('cancelled', null, true)).toBe('none');
    });

    it.each(['device-not-selected', 'device-disconnected', 'device-mismatch'] as const)(
        'asks for the device on %s',
        rejection => {
            expect(react(rejection)).toBe('deviceDisconnected');
        },
    );

    it.each(['unstake-above-staked', 'withdraw-request-not-filled', 'nonce-unavailable'])(
        'says the transaction was not signed when the product refuses with %s',
        code => {
            expect(react('adapter-failed', signFailure(code))).toBe('signFailed');
        },
    );

    it('says the transaction was not signed when the chain moved away from the quote', () => {
        expect(react('adapter-failed', signFailure('INSUFFICIENT_ACTIVE_STAKE', true))).toBe(
            'signFailed',
        );
    });

    it.each(['build-failed', 'calldata-mismatch'])(
        'says the transaction could not be prepared on %s',
        code => {
            expect(react('adapter-failed', signFailure(code))).toBe('preparationFailed');
        },
    );

    it.each(['Device_InvalidState', 'signing-failed', null])(
        'takes the device failure %s for a lost device, as the review always did',
        code => {
            expect(react('adapter-failed', signFailure(code))).toBe('deviceDisconnected');
        },
    );
});

describe('getStakingBroadcastReaction', () => {
    it('says the transaction was not submitted when the push fails', () => {
        expect(getStakingBroadcastReaction('adapter-failed')).toBe('pushFailed');
    });

    it('leaves a signature past its deadline to the timer', () => {
        expect(getStakingBroadcastReaction('step-expired')).toBe('none');
    });
});
