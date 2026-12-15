import { selectCoinjoinAccounts } from '@suite/coinjoin';
import { openDeferredModal } from '@suite/modal';
import { selectHasExperimentalFeature } from '@suite/settings';
import { TorSettings } from '@suite/tor-desktop';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { SettingsGeneral, useSelector } from '@trezor/suite';

export const DesktopSettingsGeneralPage = () => {
    const coinjoinAccounts = useSelector(selectCoinjoinAccounts);
    const isExternalPortVisible = useSelector(selectHasExperimentalFeature('tor-external'));
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { dispatch } = useServices(injectDispatch);

    // Disabling Tor stops any active coinjoin; warn the user before switching Tor off.
    const handleBeforeTorDisable = async () => {
        if (coinjoinAccounts.length === 0) {
            return false;
        }

        const isKeepRunningTor = await dispatch(
            openDeferredModal({ type: 'disable-tor-stop-coinjoin' }),
        );

        return !!isKeepRunningTor;
    };

    return (
        <SettingsGeneral
            deviceKey={selectedDeviceKey}
            torSettings={
                <TorSettings
                    onBeforeDisable={handleBeforeTorDisable}
                    isExternalPortVisible={isExternalPortVisible}
                />
            }
        />
    );
};
