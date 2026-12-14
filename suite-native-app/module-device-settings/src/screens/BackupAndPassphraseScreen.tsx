import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectIsDeviceBackupUnfinished,
    selectIsDeviceInitialized,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { DynamicScreenHeader, Screen } from '@suite-native/navigation';

import { CheckBackupCard } from '../components/CheckBackupCard';
import { PassphraseCard } from '../components/PassphraseCard';

export const BackupAndPassphraseScreen = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isDeviceInitialized = useSelector((state: DeviceRootState) =>
        selectIsDeviceInitialized(state, selectedDeviceKey),
    );
    const isDeviceBackupUnfinished = useSelector((state: DeviceRootState) =>
        selectIsDeviceBackupUnfinished(state, selectedDeviceKey),
    );
    const isCheckBackupAvailable = isDeviceInitialized && !isDeviceBackupUnfinished;

    return (
        <Screen
            header={
                <DynamicScreenHeader
                    title={<Translation id="moduleDeviceSettings.backupAndPassphrase.title" />}
                    closeActionType="back"
                />
            }
        >
            <VStack spacing="sp16">
                {isCheckBackupAvailable && <CheckBackupCard />}
                <PassphraseCard deviceKey={selectedDeviceKey} />
            </VStack>
        </Screen>
    );
};
