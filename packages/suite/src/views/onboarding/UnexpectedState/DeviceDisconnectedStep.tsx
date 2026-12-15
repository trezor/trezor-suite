import { OnboardingCard } from '@suite/onboarding-components';
import { type DeviceKey } from '@suite-common/suite-types';
import { PlugsConnectedIcon } from '@trezor/icons';

import { PrerequisitesGuide } from '#src/components/suite/PrerequisitesGuide/PrerequisitesGuide';

type DeviceDisconnectedStepProps = {
    deviceKey: DeviceKey | undefined;
};

export const DeviceDisconnectedStep = ({ deviceKey }: DeviceDisconnectedStepProps) => (
    <OnboardingCard icon={PlugsConnectedIcon} device={undefined}>
        <PrerequisitesGuide
            deviceKey={deviceKey}
            // Onboarding is small (vertically) so we hide the image to make it fit
            showDeviceImage={false}
        />
    </OnboardingCard>
);
