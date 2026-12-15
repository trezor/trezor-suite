import { type MouseEventHandler } from 'react';

import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { selectRecoveryStatus } from '@suite/recovery';
import { type DeviceKey } from '@suite-common/suite-types';
import { Banner } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { TrezorBodyIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { rerunRecoveryThunk } from '#src/actions/onboarding/onboardingActions';
import { TroubleshootingTips } from '#src/components/suite/troubleshooting/TroubleshootingTips';
import { useSelector } from '#src/hooks/suite/useSelector';

type DeviceRecoveryModeProps = {
    deviceKey: DeviceKey | undefined;
};

export const DeviceRecoveryMode = ({ deviceKey }: DeviceRecoveryModeProps) => {
    const recoveryStatus = useSelector(selectRecoveryStatus);
    const { dispatch } = useServices(injectDispatch);

    const { isLocked } = useDevice(deviceKey);

    if (recoveryStatus === 'in-progress') {
        return null;
    }

    const handleClick: MouseEventHandler = e => {
        e.stopPropagation();
        dispatch(rerunRecoveryThunk());
    };

    return (
        <TroubleshootingTips
            label={<Translation id="TR_DEVICE_IN_RECOVERY_MODE" />}
            cta={
                <Banner.Button isDisabled={isLocked()} onClick={handleClick}>
                    <Translation id="TR_CONTINUE" />
                </Banner.Button>
            }
            intent="warning"
            items={[
                {
                    key: 'recovery-mode',
                    heading: <Translation id="TR_DEVICE_IN_RECOVERY_MODE" />,
                    description: <Translation id="TR_DEVICE_IN_RECOVERY_MODE_DESC" />,
                    icon: TrezorBodyIcon,
                },
            ]}
        />
    );
};
