import { type DeviceKey } from '@suite-common/suite-types';
import { Card } from '@trezor/components';
import { DeviceCompromisedContent } from '@trezor/suite';

import { WelcomeLayout } from '../layouts/WelcomeLayout';

type DeviceCompromisedScreenProps = {
    deviceKey: DeviceKey | undefined;
};

/**
 * Screen displayed when one of the non-interactive security checks has failed, i.e. checks that
 * run automatically, without prompting the user, as part of certain flows.
 * In the happy-case scenario, these checks have no visible UX at all.
 * The interactive checks, meanwhile, are handled by `InteractiveDeviceChecksFlow`.
 */
export const DeviceCompromisedScreen = ({ deviceKey }: DeviceCompromisedScreenProps) => (
    <WelcomeLayout showAccounts={false}>
        <Card data-testid="@device-compromised" paddingType="large">
            <DeviceCompromisedContent deviceKey={deviceKey} />
        </Card>
    </WelcomeLayout>
);
