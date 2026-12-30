import { type StakingOperationError } from '@suite-common/earn-staking';
import { type PrecomposedTransaction } from '@trezor/network-module-suite-common-types';

import { getStakingFeeEstimationFailure } from './getStakingFeeEstimationFailure';

const composeFailure = (overrides: Partial<StakingOperationError> = {}): StakingOperationError => ({
    kind: 'compose-failed',
    rejection: null,
    code: null,
    ...overrides,
});

const errorLevel = (error: string) => ({ type: 'error', error }) as PrecomposedTransaction;

describe('getStakingFeeEstimationFailure', () => {
    it('has no failure for a quote the engine priced', () => {
        expect(getStakingFeeEstimationFailure({ error: null, normalLevel: undefined })).toBeNull();
    });

    it.each([
        [composeFailure({ rejection: 'invalid-custom-fee' }), 'compose-rejected'],
        [composeFailure({ code: 'fee-estimate-failed' }), 'estimation-failed'],
        [composeFailure({ code: 'build-failed' }), 'preparation-failed'],
        [composeFailure({ code: 'backend-unavailable' }), 'unexpected'],
        [composeFailure({ kind: 'plan-failed', code: 'amount-required' }), 'unexpected'],
    ] as const)('names why the operation could not be prepared: %j', (error, failure) => {
        expect(getStakingFeeEstimationFailure({ error, normalLevel: undefined })).toBe(failure);
    });

    it.each([
        ['TR_STAKE_TX_PREPARATION_FAILED', 'preparation-failed'],
        ['TR_STAKE_SOL_FEE_ESTIMATE_INVALID', 'invalid-estimate'],
        ['SOMETHING_THE_SELECTOR_CANNOT_NAME', 'estimation-failed'],
    ] as const)('names the level error %s', (error, failure) => {
        expect(
            getStakingFeeEstimationFailure({ error: null, normalLevel: errorLevel(error) }),
        ).toBe(failure);
    });

    it('leaves a level error the fee selector names to the selector', () => {
        expect(
            getStakingFeeEstimationFailure({
                error: null,
                normalLevel: errorLevel('AMOUNT_NOT_ENOUGH_CURRENCY_FEE'),
            }),
        ).toBeNull();
    });

    it('does not take a failed signing for a failed estimate', () => {
        expect(
            getStakingFeeEstimationFailure({
                error: composeFailure({ kind: 'sign-failed', code: 'signing-failed' }),
                normalLevel: undefined,
            }),
        ).toBeNull();
    });
});
