import {
    type MetadataRootState,
    selectIsLabelingAvailableForEntity,
    selectIsLabelingInitPossible,
    selectIsMetadataEnabled,
} from '@suite/metadata';
import {
    type DesktopSuiteSyncRootState,
    selectDesktopSuiteSyncInteraction,
} from '@suite/suite-sync';
import { selectDeviceByStaticSessionId } from '@suite-common/device';
import { type MessageSystemRootState } from '@suite-common/message-system';
import {
    type WithSuiteSyncAndDeviceState,
    getIsSuiteSyncLabelingActionEnabled,
    selectIsSuiteSyncEnabled,
    selectIsSuiteSyncInitPossible,
} from '@suite-common/suite-sync';
import { type DeviceKey } from '@suite-common/suite-types';
import { type StaticSessionId } from '@trezor/connect';

export type SelectIsLabelActionEnabledState = WithSuiteSyncAndDeviceState &
    MetadataRootState &
    DesktopSuiteSyncRootState &
    MessageSystemRootState;

export const selectIsLabelActionEnabled = (
    state: SelectIsLabelActionEnabledState,
    deviceStaticSessionId: StaticSessionId,
    legacyEntityKey: string,
    deviceKey: DeviceKey | undefined,
): boolean => {
    const isSuiteSyncEnabled = selectIsSuiteSyncEnabled(state);

    if (isSuiteSyncEnabled) {
        const device = selectDeviceByStaticSessionId(state, deviceStaticSessionId);
        const suiteSyncInteraction = selectDesktopSuiteSyncInteraction(
            state,
            deviceStaticSessionId,
            selectIsMetadataEnabled(state),
        );

        if (suiteSyncInteraction === 'keys-needed' && device?.connected === false) {
            return false;
        }

        return getIsSuiteSyncLabelingActionEnabled(suiteSyncInteraction);
    }

    const isSuiteSyncInitPossible = selectIsSuiteSyncInitPossible(state, deviceStaticSessionId);

    const isLegacyLabelingInitPossible = selectIsLabelingInitPossible(state, deviceKey);
    const isLegacyLabelingEnabled = selectIsLabelingAvailableForEntity(
        state,
        legacyEntityKey,
        deviceStaticSessionId,
        deviceKey,
    );

    return isSuiteSyncInitPossible || isLegacyLabelingEnabled || isLegacyLabelingInitPossible;
};
