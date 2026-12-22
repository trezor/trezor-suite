import { selectShouldRouterAppSkipInteractiveDeviceChecks } from '@suite/authenticity-checks';
import type { RouterRootState } from '@suite/router';
import {
    type SuiteSettingsRootState,
    selectIsDeviceAuthenticityCheckEnabled,
} from '@suite/settings';
import { type DeviceRootState, selectSelectedDevice } from '@suite-common/device';
import { selectIsAnyDeviceCheckRequired } from '@suite-common/device-authenticity';
import type { PersistentDeviceDataRootState } from '@suite-common/persistent-device-data';

import type { SuiteRootState } from '#src/reducers/suite/suiteReducer';

import { selectPrerequisite } from './suiteSelectors';

type InteractiveDeviceChecksRootState = SuiteRootState &
    RouterRootState &
    DeviceRootState &
    PersistentDeviceDataRootState &
    SuiteSettingsRootState;

const selectAreDeviceChecksExcludedByPrerequisite = (
    state: SuiteRootState & RouterRootState & DeviceRootState,
): boolean => {
    const prerequisite = selectPrerequisite(state);
    if (prerequisite === null) return false; // no prerequisite – checks are not excluded.
    const allowedPrerequisites = ['device-initialize', 'firmware-missing'];

    return !allowedPrerequisites.includes(prerequisite);
};

/**
 * Whether the Interactive Device Checks Flow should be displayed.
 * Purely declarative: the flow is displayed as long as any of the checks is required.
 * A passed check is persisted, so it is no longer required, and the flow moves on by itself.
 * A failed check stays required, so its failure screen sticks naturally.
 */
export const selectIsInteractiveDeviceChecksFlowDisplayed = (
    state: InteractiveDeviceChecksRootState,
): boolean =>
    selectIsAnyDeviceCheckRequired(
        state,
        selectSelectedDevice(state),
        selectIsDeviceAuthenticityCheckEnabled(state),
    ) &&
    !selectShouldRouterAppSkipInteractiveDeviceChecks(state) &&
    !selectAreDeviceChecksExcludedByPrerequisite(state);
