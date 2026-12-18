import { useSelector } from 'react-redux';

import { selectCoinjoinAccounts } from '@suite/coinjoin';
import { openDeferredModal } from '@suite/modal';
import { selectHasExperimentalFeature } from '@suite/settings';
import { TorSettings } from '@suite/tor-desktop';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { SettingsGeneral } from '@trezor/suite';

export const DesktopSettingsGeneralPage = () => {
    const coinjoinAccounts = useSelector(selectCoinjoinAccounts);
    const isExternalPortVisible = useSelector(selectHasExperimentalFeature('tor-external'));
    const { dispatch } = useServices(injectDispatch);

    // Disabling Tor stops Privacy account syncing and any active coinjoin; warn the user before switching Tor off.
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
            torSettings={
                <TorSettings
                    onBeforeDisable={handleBeforeTorDisable}
                    isExternalPortVisible={isExternalPortVisible}
                />
            }
        />
    );
};
