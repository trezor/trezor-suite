import { useSelector } from 'react-redux';

import { selectSelectedDevice } from '@suite-common/device';
import {
    type PersistentDeviceDataRootState,
    selectIsDeviceVisualCheckRequired,
} from '@suite-common/persistent-device-data';
import { Box, Card } from '@trezor/components';

import { DeviceAuthenticityCheck } from './DeviceAuthenticityCheck';
import { DeviceVisualCheck } from './DeviceVisualCheck';

/**
 * Orchestrator component for the two interactive device checks, i.e. the checks that need to
 * prompt the user for confirmation, and can be rerun again until success. They run in this sequence:
 * 1. Device Visual Check: all devices. "Failure" is always immediately reversible by user action.
 * 2. Device Authenticity check: only Trezor Safe devices. Failure is persisted, but retriable by reconnecting.
 * The current step is derived from the persisted results. Once all checks pass, the flow is no longer displayed.
 * Intended to be displayed according to `selectIsInteractiveDeviceChecksFlowDisplayed`.
 * Fresh devices go through these checks inside onboarding instead.
 * The failure case for non-interactive checks is handled by `DeviceCompromisedScreen`.
 */
export const InteractiveDeviceChecksFlow = () => {
    const selectedDevice = useSelector(selectSelectedDevice);
    const isDeviceVisualCheckRequired = useSelector((state: PersistentDeviceDataRootState) =>
        selectIsDeviceVisualCheckRequired(state, selectedDevice),
    );

    if (isDeviceVisualCheckRequired) {
        return (
            <Card paddingType="large">
                <DeviceVisualCheck />
            </Card>
        );
    }

    return (
        <Box padding={{ top: 40 }} width="100%">
            <DeviceAuthenticityCheck hasSuccessScreen={false} />
        </Box>
    );
};
