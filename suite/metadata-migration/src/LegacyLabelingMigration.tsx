import { useState } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { Anchor, SettingsAnchor } from '@suite/router';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { selectIsSuiteSyncEnabled } from '@suite-common/suite-sync';
import { type DeviceKey } from '@suite-common/suite-types';
import { type StaticSessionId } from '@trezor/connect';
import { SectionItem } from '@trezor/product-components';

import { LegacyLabelingMigrationModal } from './LegacyLabelingMigrationModal';
import type { MigrationError } from './legacyLabelsMigration';
import { isMigratableDevice } from './migrationUtils';

export type LegacyLabelingMigrationProps = {
    deviceKey: DeviceKey | undefined;
    onSuiteSyncError: (params: {
        error: MigrationError['cause'];
        deviceStaticSessionId: StaticSessionId;
    }) => void;
};

export const LegacyLabelingMigration = ({
    deviceKey,
    onSuiteSyncError,
}: LegacyLabelingMigrationProps) => {
    const [isModalVisible, setIsModalVisible] = useState(false);
    const selectedDevice = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, deviceKey),
    );
    const isSuiteSyncEnabled = useSelector(selectIsSuiteSyncEnabled);

    const isMigratable = isMigratableDevice(selectedDevice);

    if (!isSuiteSyncEnabled) {
        return null;
    }

    return (
        <>
            {isModalVisible && (
                <LegacyLabelingMigrationModal
                    onCancel={() => setIsModalVisible(false)}
                    onFinish={() => setIsModalVisible(false)}
                    onSuiteSyncError={onSuiteSyncError}
                />
            )}
            <Anchor anchorId={SettingsAnchor.LabelingMigration}>
                {({ anchorId, anchorRef, shouldHighlight }) => (
                    <SectionItem
                        data-testid={anchorId}
                        ref={anchorRef}
                        shouldHighlight={shouldHighlight}
                        title={<Translation id="TR_LABELING_MIGRATION_TITLE" />}
                        description={<Translation id="TR_LABELING_MIGRATION_DESCRIPTION" />}
                        actions={
                            <SectionItem.Button
                                intent="brand"
                                onClick={() => setIsModalVisible(true)}
                                isDisabled={!isMigratable}
                                data-testid="@settings/metadata/migrate-button"
                                tooltip={{
                                    isActive: !isMigratable,
                                    content: <Translation id="TR_DEVICE_NOT_CONNECTED" />,
                                }}
                            >
                                <Translation id="TR_MIGRATE" />
                            </SectionItem.Button>
                        }
                    />
                )}
            </Anchor>
        </>
    );
};
