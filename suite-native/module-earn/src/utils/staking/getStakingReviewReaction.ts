import { type StakingEngineRejection, type StakingStepError } from '@suite-common/earn-staking';
import { STAKING_PRODUCT_ERROR_CODES } from '@suite-common/earn-staking-common';
import { isArrayMember } from '@trezor/utils';

import { type EarnReviewErrorReaction } from '../earn/utils';

// The session moved on from what the review asked for, or the timer already speaks for it.
const SILENT_REJECTIONS = [
    'step-expired',
    'step-not-ready',
    'step-in-flight',
    'attempt-superseded',
    'session-replaced',
    'session-not-found',
] as const satisfies StakingEngineRejection[];

const DEVICE_REJECTIONS = [
    'device-not-selected',
    'device-disconnected',
    'device-mismatch',
] as const satisfies StakingEngineRejection[];

// The transaction the product was about to sign is not the one it composed.
const PREPARATION_ERROR_CODES: readonly string[] = [
    STAKING_PRODUCT_ERROR_CODES.buildFailed,
    STAKING_PRODUCT_ERROR_CODES.calldataInvalid,
    STAKING_PRODUCT_ERROR_CODES.calldataMismatch,
];

const PRODUCT_ERROR_CODES: readonly string[] = Object.values(STAKING_PRODUCT_ERROR_CODES);

type GetStakingSigningReactionParams = {
    rejection: StakingEngineRejection;
    /** The error the engine left on the step, which names why a product or the device failed. */
    stepError: StakingStepError | null;
    /** The review itself cancelled the signing: it was left, or signs anew. */
    isCancelRequested: boolean;
};

export const getStakingSigningReaction = ({
    rejection,
    stepError,
    isCancelRequested,
}: GetStakingSigningReactionParams): EarnReviewErrorReaction => {
    if (isArrayMember(rejection, SILENT_REJECTIONS)) {
        return 'none';
    }

    if (isArrayMember(rejection, DEVICE_REJECTIONS)) {
        return 'deviceDisconnected';
    }

    if (rejection === 'cancelled') {
        return isCancelRequested ? 'none' : 'popScreen';
    }

    if (rejection !== 'adapter-failed') {
        return 'signFailed';
    }

    const code = stepError?.code ?? null;

    if (code !== null && PREPARATION_ERROR_CODES.includes(code)) {
        return 'preparationFailed';
    }

    // The chain moved away from the quote, or the product refused to sign it.
    if (
        stepError?.isAccountStale === true ||
        (code !== null && PRODUCT_ERROR_CODES.includes(code))
    ) {
        return 'signFailed';
    }

    return 'deviceDisconnected';
};

export const getStakingBroadcastReaction = (
    rejection: StakingEngineRejection,
): EarnReviewErrorReaction => (isArrayMember(rejection, SILENT_REJECTIONS) ? 'none' : 'pushFailed');
