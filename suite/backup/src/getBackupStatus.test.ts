import type { BackupRun } from './createDeviceBackup';
import { getBackupStatus } from './getBackupStatus';

describe(getBackupStatus.name, () => {
    const idleRun: BackupRun = { status: 'idle' };
    const failedRun: BackupRun = { status: 'failed', error: 'error message' };
    const inProgressRun: BackupRun = { status: 'in-progress' };

    it('returns "finished" if backup_availability is Available and no error is set', () => {
        [idleRun, inProgressRun].forEach(run => {
            expect(getBackupStatus(run, 'Available')).toBe('finished');
        });
    });

    it('returns "finished" if backup_availability is NotAvailable and no error is set', () => {
        [idleRun, inProgressRun].forEach(run => {
            expect(getBackupStatus(run, 'NotAvailable')).toBe('finished');
        });
    });

    it('returns "error" if the run failed even when availability indicates finished', () => {
        (['Available', 'NotAvailable'] as const).forEach(availability => {
            expect(getBackupStatus(failedRun, availability)).toBe('error');
        });
    });

    it('returns "error" if the run failed', () => {
        expect(getBackupStatus(failedRun, 'Required')).toBe('error');
    });

    it('returns "in-progress" if the run is in progress', () => {
        expect(getBackupStatus(inProgressRun, 'Required')).toBe('in-progress');
    });

    it('returns "initial" if none of the above', () => {
        expect(getBackupStatus(idleRun, 'Required')).toBe('initial');
    });
});
