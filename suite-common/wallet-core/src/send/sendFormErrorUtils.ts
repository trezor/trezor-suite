import { type ERRORS as CONNECT_ERRORS } from '@trezor/connect-common/src/constants';

import { type PushTransactionError } from './sendFormTypes';

const PENDING_CONFLICT_MESSAGE = 'could not replace existing tx';

export const getPushTransactionError = ({
    code,
    message,
}: CONNECT_ERRORS.SerializedError): PushTransactionError => ({
    error: message.includes(PENDING_CONFLICT_MESSAGE)
        ? 'push-transaction-pending-conflict'
        : 'push-transaction-failed',
    errorCode: code,
    message,
});
