import { useSelector } from 'react-redux';

import { useTranslation } from '@suite/intl';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { type DiscoveryRootState, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { isDesktop } from '@trezor/env-utils';
import { TrezorLogoIcon } from '@trezor/icons';
import { QuickActionButton, mapTrezorModelToIcon } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { type DesktopUpdateRootState } from '../desktopUpdateReducer';
import { UpdateTooltip } from './UpdateTooltip';
import { selectUpdateStatus } from './selectUpdateStatus';
import {
    isSuiteUpdateInstallable,
    mapDeviceUpdateToClick,
    mapSuiteUpdateToClick,
    mapUpdateStatusToIcon,
    mapUpdateStatusToIntent,
} from './updateQuickActionTypes';

type UpdateStatusActionBarIconProps = {
    deviceKey: DeviceKey | undefined;
    isSidebarCollapsed: boolean;
};

export const UpdateStatusActionBarIcon = ({
    deviceKey,
    isSidebarCollapsed,
}: UpdateStatusActionBarIconProps) => {
    const { translationString } = useTranslation();
    const discoveryInProgress = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasRunningDiscovery(state, deviceKey),
    );

    const { updateStatus, updateStatusDevice, updateStatusSuite } = useSelector(
        (state: DesktopUpdateRootState & DeviceRootState) => selectUpdateStatus(state, deviceKey),
    );
    const displayDeviceUpdateStatusBar = !discoveryInProgress;
    // Must match `selectShouldShowUpdateNotificationBanner`, as the banner replaces the tooltip.
    const hideUpdateQuickAction =
        !isSidebarCollapsed &&
        (isSuiteUpdateInstallable(updateStatusSuite) ||
            !['up-to-date', 'disconnected'].includes(updateStatusDevice));
    const isSuiteUpdateStatusShown =
        isSuiteUpdateInstallable(updateStatusSuite) || updateStatus === 'os-not-supported';

    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const { dispatch } = useServices(injectDispatch);

    const updateSubIcon = mapUpdateStatusToIcon[updateStatus];

    const isDesktopSuite = isDesktop();

    const suiteOnClick = mapSuiteUpdateToClick[updateStatusSuite];
    const deviceOnClick = displayDeviceUpdateStatusBar
        ? mapDeviceUpdateToClick[updateStatusDevice]
        : null;

    const suiteOnClickHandler = suiteOnClick ? () => suiteOnClick({ dispatch }) : undefined;
    const deviceOnClickHandler = deviceOnClick ? () => deviceOnClick({ dispatch }) : undefined;

    const handleClick = () => {
        if (isSuiteUpdateStatusShown) {
            suiteOnClickHandler?.();
        } else if (updateStatusDevice !== 'up-to-date') {
            deviceOnClickHandler?.();
        }
    };

    const anyUpdateInfoAvailable = isDesktopSuite || displayDeviceUpdateStatusBar;

    if (!anyUpdateInfoAvailable) {
        return null;
    }

    return (
        <QuickActionButton
            aria-label={translationString('TR_QUICK_ACTION_UPDATE_STATUS')}
            onClick={handleClick}
            tooltip={{
                isActive: !hideUpdateQuickAction,
                content: (
                    <UpdateTooltip
                        deviceKey={deviceKey}
                        displayDeviceUpdateStatus={displayDeviceUpdateStatusBar}
                        updateStatusDevice={updateStatusDevice}
                        onClickSuite={suiteOnClickHandler}
                        updateStatusSuite={updateStatusSuite}
                        onClickDevice={deviceOnClickHandler}
                    />
                ),
            }}
            icon={
                isSuiteUpdateStatusShown || !device?.features
                    ? TrezorLogoIcon
                    : mapTrezorModelToIcon[device.features.internal_model]
            }
            subIconIntent={mapUpdateStatusToIntent[updateStatus]}
            subIcon={updateSubIcon}
        />
    );
};
