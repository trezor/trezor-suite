// PROTOTYPE: lets the button prototype page open a yield deposit straight on its second step, so
// testers see the mid-flow buttons without entering an amount and approving first. Not meant to
// be merged.

export type PrototypeYieldDepositStep = 'approve' | 'action';

export const PROTOTYPE_YIELD_DEPOSIT_AMOUNT = '1';

let requestedStep: PrototypeYieldDepositStep | undefined;

export const requestPrototypeYieldDepositStep = (step: PrototypeYieldDepositStep) => {
    requestedStep = step;
};

/** Returns the requested step once, so only the deposit opened from the prototype page jumps. */
export const takePrototypeYieldDepositStep = (): PrototypeYieldDepositStep | undefined => {
    const step = requestedStep;
    requestedStep = undefined;

    return step;
};
