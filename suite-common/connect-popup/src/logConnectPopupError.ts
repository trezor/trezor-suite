import { getReportableErrorCode } from '@suite-common/wallet-core';
import { getLoggableError } from '@trezor/utils';

export const logConnectPopupError = (text: string, error: { code?: string } | undefined) => {
    console.error(getLoggableError(text, error, getReportableErrorCode(error?.code)));
};
