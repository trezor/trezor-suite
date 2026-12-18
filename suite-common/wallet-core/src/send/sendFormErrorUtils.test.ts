import { getPushTransactionError } from './sendFormErrorUtils';

describe('getPushTransactionError', () => {
    it('reports a rejected replacement of a pending transaction as a pending conflict', () => {
        const message = '-32000: could not replace existing tx';

        expect(getPushTransactionError({ code: 'Backend_Error', message })).toEqual({
            error: 'push-transaction-pending-conflict',
            errorCode: 'Backend_Error',
            message,
        });
    });

    it('reports any other rejected broadcast as a failed push', () => {
        const message = '-32000: nonce too low';

        expect(getPushTransactionError({ code: 'Backend_Error', message })).toEqual({
            error: 'push-transaction-failed',
            errorCode: 'Backend_Error',
            message,
        });
    });
});
