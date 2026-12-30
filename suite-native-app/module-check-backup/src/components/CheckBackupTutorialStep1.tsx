import { Translation } from '@suite-native/intl';

import { CheckBackupTutorialStep } from './CheckBackupTutorialStep';

export const CheckBackupTutorialStep1 = () => (
    <CheckBackupTutorialStep
        stepId="checkBackupTutorialStep1"
        callout={<Translation id="moduleCheckBackup.checkBackupTutorialScreen.step1.callout" />}
        title={<Translation id="moduleCheckBackup.checkBackupTutorialScreen.step1.title" />}
        description={
            <Translation id="moduleCheckBackup.checkBackupTutorialScreen.step1.description" />
        }
    />
);
