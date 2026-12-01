import type { BackupState } from './backupReducer';

export interface BackupRootState {
    backup: BackupState;
}

export const selectBackup = (state: BackupRootState) => state.backup;
