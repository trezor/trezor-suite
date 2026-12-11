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
