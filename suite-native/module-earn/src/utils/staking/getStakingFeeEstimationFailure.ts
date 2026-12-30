import { type FeeEstimationFailure } from '@suite-common/analytics';
import { type StakingOperationError } from '@suite-common/earn-staking';
import { STAKING_PRODUCT_ERROR_CODES } from '@suite-common/earn-staking-common';
import { isPrecomposedTransactionError } from '@suite-native/transaction-management';
import { type PrecomposedTransaction } from '@trezor/network-module-suite-common-types';

type GetStakingFeeEstimationFailureParams = {
    error: StakingOperationError | null;
    normalLevel: PrecomposedTransaction | undefined;
};

const getPreparationFailure = ({
    rejection,
    code,
}: StakingOperationError): FeeEstimationFailure => {
    if (rejection !== null) return 'compose-rejected';
    if (code === STAKING_PRODUCT_ERROR_CODES.feeEstimateFailed) return 'estimation-failed';
    if (code === STAKING_PRODUCT_ERROR_CODES.buildFailed) return 'preparation-failed';

    return 'unexpected';
};

const getLevelFailure = (error: string): FeeEstimationFailure | null => {
    if (error === 'TR_STAKE_TX_PREPARATION_FAILED') return 'preparation-failed';
    if (error === 'TR_STAKE_SOL_FEE_ESTIMATE_INVALID') return 'invalid-estimate';

    return isPrecomposedTransactionError(error) ? null : 'estimation-failed';
};

// Why the form has no fee to show and offers a retry in its place. A level error the fee
// selector can name, as a balance too low for the fee, is not one: the selector shows it.
export const getStakingFeeEstimationFailure = ({
    error,
    normalLevel,
}: GetStakingFeeEstimationFailureParams): FeeEstimationFailure | null => {
    if (error?.kind === 'plan-failed' || error?.kind === 'compose-failed') {
        return getPreparationFailure(error);
    }

    if (normalLevel?.type === 'error') {
        return getLevelFailure(normalLevel.error);
    }

    return null;
};
