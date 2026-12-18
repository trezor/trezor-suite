import { ERRORS } from '@trezor/connect-common/src/constants';

export const normalizeBlockchainError = (error: unknown): ERRORS.SerializedError => {
    const { code, message }: Partial<ERRORS.SerializedError> = ERRORS.serializeError(
        typeof error === 'string' ? new Error(error) : error,
    );

    const normalizedCode = typeof code === 'string' && code ? code : 'Failure_UnknownCode';

    return {
        code: normalizedCode,
        message: typeof message === 'string' && message ? message : normalizedCode,
    };
};
