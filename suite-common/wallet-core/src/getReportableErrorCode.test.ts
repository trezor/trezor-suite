import { getReportableErrorCode } from './getReportableErrorCode';

describe(getReportableErrorCode.name, () => {
    it('reports a blockchain-link error as a backend error', () => {
        expect(getReportableErrorCode('blockchain_link/connect')).toBe('Backend_Error');
    });

    it.each([
        'Device_Disconnected',
        'Backend_Error',
        'Failure_ActionCancelled',
        'Failure_PinInvalid',
        'ThpDeviceLocked',
        'ThpTransportBusy',
    ])('keeps the known Trezor Connect, firmware or THP code %s', code => {
        expect(getReportableErrorCode(code)).toBe(code);
    });

    it.each([
        'ECONNRESET',
        'xpub6CUGRUonZSQ4TWtTMmzXdrXDtypWKiKrhko4egpiMZbpiaQL2jkwSB1icqYh2cfDfVxdx4df189oLKnC5fSwqPfgyP3hooxujYzAu3fDVmz',
        '4',
        undefined,
    ])('reports %p as the unknown code', code => {
        expect(getReportableErrorCode(code)).toBe('Failure_UnknownCode');
    });
});
