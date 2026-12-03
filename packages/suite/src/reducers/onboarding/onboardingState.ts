import { type OnboardingAnalytics } from '@suite/analytics';
import { type BackupType } from '@suite-common/suite-types';

import type { AnyPath, AnyStepId, BackupMedium } from '#src/types/onboarding';

export interface OnboardingRootState {
    onboarding: OnboardingState;
}

export type SecurityStepStatus = 'initial' | 'in-progress' | 'skipping-backup' | 'finished';

export interface OnboardingState {
    securityStepStatus: SecurityStepStatus;
    backupType: BackupType;
    backupMedium: BackupMedium | null;
    isActive: boolean;
    prevDeviceId: string | null;
    activeStepId: AnyStepId;
    path: AnyPath[];
    onboardingAnalytics: Partial<OnboardingAnalytics>;
}
