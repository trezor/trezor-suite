import { useSelector } from 'react-redux';

import { selectSelectedDevice } from '@suite-common/device';
import {
    type PersistentDeviceDataRootState,
    selectDeviceNeedsManualCheck,
} from '@suite-common/persistent-device-data';
import { Box, Card } from '@trezor/components';

import { DeviceAuthenticityCheck } from './DeviceAuthenticityCheck';
import { ManualDeviceCheck } from './ManualDeviceCheck';

/**
 * Orchestrator component for the two interactive device checks, i.e. the checks that need to
 * prompt the user for confirmation, and can be rerun again until success. They run in this sequence:
 * 1. Manual Device check: all devices. "Failure" is always immediately reversible by user action.
 * 2. Device Authenticity check: only Trezor Safe devices. Failure is persisted, but retriable by reconnecting.
 * The current step is derived from the persisted results. Once all checks pass, the flow is no longer displayed.
 * Intended to be displayed according to `selectIsInteractiveDeviceChecksFlowDisplayed`.
 * Fresh devices go through these checks inside onboarding instead.
 * The failure case for non-interactive checks is handled by `DeviceCompromisedScreen`.
 */
export const InteractiveDeviceChecksFlow = () => {
    const selectedDevice = useSelector(selectSelectedDevice);
    const deviceNeedsManualCheck = useSelector((state: PersistentDeviceDataRootState) =>
        selectDeviceNeedsManualCheck(state, selectedDevice),
    );

    if (deviceNeedsManualCheck) {
        return (
            <Card paddingType="large">
                <ManualDeviceCheck />
            </Card>
        );
    }

    return (
        <Box padding={{ top: 40 }} width="100%">
            <DeviceAuthenticityCheck hasSuccessScreen={false} />
        </Box>
    );
};
