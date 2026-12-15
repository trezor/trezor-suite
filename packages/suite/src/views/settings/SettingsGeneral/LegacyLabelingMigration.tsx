import { LegacyLabelingMigration as MetadataMigrationLegacyLabelingMigration } from '@suite/metadata-migration';
import { suiteSyncErrorHandler } from '@suite/suite-sync';
import { type DeviceKey } from '@suite-common/suite-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type LegacyLabelingMigrationProps = {
    deviceKey: DeviceKey | undefined;
};

export const LegacyLabelingMigration = ({ deviceKey }: LegacyLabelingMigrationProps) => {
    const { dispatch } = useServices(injectDispatch);

    return (
        <MetadataMigrationLegacyLabelingMigration
            deviceKey={deviceKey}
            onSuiteSyncError={({ error, deviceStaticSessionId }) =>
                suiteSyncErrorHandler({
                    error,
                    dispatch,
                    deviceStaticSessionId,
                })
            }
        />
    );
};
