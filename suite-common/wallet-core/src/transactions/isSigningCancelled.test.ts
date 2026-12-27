import { isSigningCancelled } from './isSigningCancelled';

describe('isSigningCancelled', () => {
    it.each(['Failure_ActionCancelled', 'Failure_PinCancelled', 'Method_Cancel'])(
        'recognizes intentional cancellation %s',
        code => expect(isSigningCancelled({ code, message: 'cancelled' })).toBe(true),
    );

    it('recognizes the application cancellation marker', () => {
        expect(isSigningCancelled({ message: 'tx-cancelled' })).toBe(true);
    });

    it.each(['tx-timeout', 'Device disconnected', 'tx-cancelled by remote server'])(
        'does not classify %s as a user cancellation',
        message =>
            expect(isSigningCancelled({ code: 'Failure_FirmwareError', message })).toBe(false),
    );

    it('does not count a timeout carrying Method_Cancel as user cancellation', () => {
        expect(isSigningCancelled({ code: 'Method_Cancel', message: 'tx-timeout' })).toBe(false);
    });
});
