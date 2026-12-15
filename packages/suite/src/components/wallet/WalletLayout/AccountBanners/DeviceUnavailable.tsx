import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { type DeviceKey } from '@suite-common/suite-types';
import { Banner } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { applySettingsThunk } from '#src/actions/settings/deviceSettingsActions';

type DeviceUnavailableProps = {
    deviceKey: DeviceKey | undefined;
};

export const DeviceUnavailable = ({ deviceKey }: DeviceUnavailableProps) => {
    const { dispatch } = useServices(injectDispatch);
    const { device, isLocked } = useDevice(deviceKey);
    const passphraseProtection = !!device?.features?.passphrase_protection;

    if (!device?.connected || device.available || !device.features || passphraseProtection) {
        return null;
    }

    const handleButtonClick = () =>
        dispatch(applySettingsThunk({ use_passphrase: true, deviceKey }));

    return (
        <Banner
            intent="info"
            rightContent={
                <Banner.Button onClick={handleButtonClick} isLoading={isLocked()}>
                    <Translation id="TR_ACCOUNT_ENABLE_PASSPHRASE" />
                </Banner.Button>
            }
            description={<Translation id="TR_ACCOUNT_PASSPHRASE_DISABLED" />}
        />
    );
};
