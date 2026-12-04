import type { Result } from '@evolu/common';

import { ComposedStakingStep, SignedStakingStep, StakingPlan } from '../stakingPlan';
import { StakingPosition } from '../stakingPosition';

const isStakingValidationEnabled = process.env.NODE_ENV !== 'production';

type CheckedType<TError> = {
    fromUnknown: (value: unknown) => Result<unknown, TError>;
    formatError: (error: TError) => string;
};

const assertMatches = <TError>(
    type: CheckedType<TError>,
    value: unknown,
    subject: string,
): void => {
    if (!isStakingValidationEnabled) return;

    const result = type.fromUnknown(value);

    if (!result.ok) {
        throw new Error(`${subject} is invalid:\n${type.formatError(result.error)}`);
    }
};

export const assertStakingPosition = (position: StakingPosition): void =>
    assertMatches(StakingPosition, position, 'Staking position');

export const assertStakingPlan = (plan: StakingPlan): void =>
    assertMatches(StakingPlan, plan, 'Staking plan');

export const assertComposedStakingStep = (composedStep: ComposedStakingStep): void =>
    assertMatches(ComposedStakingStep, composedStep, 'Composed staking step');

export const assertSignedStakingStep = (signedStep: SignedStakingStep): void =>
    assertMatches(SignedStakingStep, signedStep, 'Signed staking step');
