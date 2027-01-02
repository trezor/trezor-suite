import { getReportableErrorCode } from '@suite-common/wallet-core';
import { getLoggableError } from '@trezor/utils';

export const logConnectPopupError = (text: string, error: unknown) => {
    const code =
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        typeof error.code === 'string'
            ? error.code
            : undefined;

    console.error(getLoggableError(text, error, getReportableErrorCode(code)));
};
