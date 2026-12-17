import { type ERRORS } from '@trezor/connect-common';

type StakingAdapterErrorOptions = {
    isAccountStale?: boolean;
};

export class StakingAdapterError extends Error {
    readonly code: string;
    readonly isAccountStale: boolean;

    constructor(code: string, { isAccountStale = false }: StakingAdapterErrorOptions = {}) {
        super(code);
        this.name = 'StakingAdapterError';
        this.code = code;
        this.isAccountStale = isAccountStale;
    }
}

export const isStakingAdapterError = (error: unknown): error is StakingAdapterError =>
    error instanceof StakingAdapterError && error.name === 'StakingAdapterError';

export const STAKING_OPERATION_ERROR_CODES = {
    notImplemented: 'operation-not-implemented',
    notSupported: 'operation-not-supported',
} as const;

export type StakingOperationErrorCode =
    (typeof STAKING_OPERATION_ERROR_CODES)[keyof typeof STAKING_OPERATION_ERROR_CODES];

// The codes a product refuses an operation with, its network kit's included, in one table so a form
// can name the reason and each code is spelled once across the products.
export const STAKING_PRODUCT_ERROR_CODES = {
    accountNotReady: 'account-not-ready',
    amountAboveMaximum: 'amount-above-maximum',
    amountFixed: 'amount-fixed',
    amountBelowMinimum: 'amount-below-minimum',
    amountRequired: 'amount-required',
    backendUnavailable: 'backend-unavailable',
    buildFailed: 'build-failed',
    calldataInvalid: 'calldata-invalid',
    calldataMismatch: 'calldata-mismatch',
    chainMismatch: 'chain-mismatch',
    composeFailed: 'compose-failed',
    composedStepStale: 'composed-step-stale',
    drepOptionRequired: 'drep-option-required',
    feeEstimateFailed: 'fee-estimate-failed',
    feeLevelUnavailable: 'fee-level-unavailable',
    insufficientBalance: 'insufficient-balance',
    invalidAddress: 'invalid-address',
    invalidDrep: 'invalid-drep',
    invalidResource: 'invalid-resource',
    invalidVoteAllocation: 'invalid-vote-allocation',
    missingDrep: 'missing-drep',
    networkFeeLevelsUnavailable: 'network-fee-levels-unavailable',
    nonceOccupied: 'nonce-occupied',
    nonceTooLow: 'nonce-too-low',
    nonceUnavailable: 'nonce-unavailable',
    nothingToClaim: 'nothing-to-claim',
    nothingToWithdraw: 'nothing-to-withdraw',
    operationUnavailable: 'operation-unavailable',
    planNotFinal: 'plan-not-final',
    poolStateUnavailable: 'pool-state-unavailable',
    replacementUnderpriced: 'replacement-underpriced',
    reportFailed: 'report-failed',
    resourceRequired: 'resource-required',
    stakeKeyNotRegistered: 'stake-key-not-registered',
    tooManyRepresentatives: 'too-many-representatives',
    transactionExpired: 'transaction-expired',
    transactionFailed: 'transaction-failed',
    unknownOption: 'unknown-option',
    unstakeAboveStaked: 'unstake-above-staked',
    unstakeLimitReached: 'unstake-limit-reached',
    unstakeSplitInvalid: 'unstake-split-invalid',
    unsupportedNetwork: 'unsupported-network',
    voteNotWhole: 'vote-not-whole',
    voteUnchanged: 'vote-unchanged',
    votesAboveVotingPower: 'votes-above-voting-power',
    votesRequired: 'votes-required',
    withdrawAmountChanged: 'withdraw-amount-changed',
    withdrawRequestNotFilled: 'withdraw-request-not-filled',
} as const;

export type StakingProductErrorCode =
    (typeof STAKING_PRODUCT_ERROR_CODES)[keyof typeof STAKING_PRODUCT_ERROR_CODES];

export const STAKING_SIGNING_ERROR_CODES = {
    cancelled: 'signing-cancelled',
    expired: 'signing-expired',
    failed: 'signing-failed',
    insufficientBalance: 'signing-insufficient-balance',
} as const;

export type StakingSigningErrorCode =
    (typeof STAKING_SIGNING_ERROR_CODES)[keyof typeof STAKING_SIGNING_ERROR_CODES];

const SIGNING_CANCELLED_CONNECT_CODES = [
    'Failure_ActionCancelled',
    'Failure_PinCancelled',
    'Method_Cancel',
] as const satisfies ERRORS.ErrorCode[];

export type StakingConnectFailure = {
    error: string;
    code?: string;
};

export const getStakingSigningErrorCode = ({ error, code }: StakingConnectFailure): string => {
    if (error === 'tx-timeout') {
        return STAKING_SIGNING_ERROR_CODES.expired;
    }

    if (
        error === 'tx-cancelled' ||
        SIGNING_CANCELLED_CONNECT_CODES.some(cancelledCode => cancelledCode === code)
    ) {
        return STAKING_SIGNING_ERROR_CODES.cancelled;
    }

    return code ?? STAKING_SIGNING_ERROR_CODES.failed;
};
