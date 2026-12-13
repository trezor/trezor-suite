import type {
    ComposedStakingStep,
    StakingFeeLevel,
    StakingStepOutput,
} from '@suite-common/earn-staking-common';
import type {
    PrecomposedLevels,
    PrecomposedTransaction,
    PrecomposedTransactionError,
    PrecomposedTransactionFinal,
} from '@trezor/network-module-suite-common-types';

const toPrecomposedTransaction = (
    level: StakingFeeLevel,
    outputs: readonly StakingStepOutput[],
): PrecomposedTransaction => {
    if (level.type === 'error') {
        // The fee pickers key on the precomposed error, which was always the message id; a kit's
        // level may keep its own code under it, as the stale Solana levels keep the runtime's.
        return {
            type: 'error',
            error: level.errorMessage?.id ?? level.error,
            errorMessage: level.errorMessage ?? undefined,
        } as PrecomposedTransactionError;
    }

    return {
        type: 'final',
        fee: level.fee,
        totalSpent: level.totalSpent,
        feePerByte: level.feePerUnit ?? '',
        feeLimit: level.feeLimit ?? undefined,
        max: level.max ?? undefined,
        bytes: level.extras.bytes ?? 0,
        inputs: [],
        outputs: outputs.map(output => ({
            address: output.address,
            amount: output.amount,
            script_type: 'PAYTOADDRESS',
        })),
        outputsPermutation: outputs.map((_output, index) => index),
        estimatedFeeLimit: level.extras.estimatedFeeLimit,
        maxFeePerGas: level.extras.maxFeePerGas,
        maxPriorityFeePerGas: level.extras.maxPriorityFeePerGas,
    } satisfies PrecomposedTransactionFinal;
};

export const toPrecomposedLevels = (composedStep: ComposedStakingStep): PrecomposedLevels =>
    Object.fromEntries(
        Object.entries(composedStep.feeLevels).flatMap(([label, level]) =>
            level === undefined
                ? []
                : [[label, toPrecomposedTransaction(level, composedStep.outputs)]],
        ),
    );
