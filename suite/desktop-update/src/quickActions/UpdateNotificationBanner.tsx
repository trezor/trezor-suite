import { useSelector } from 'react-redux';

import { Translation, type TranslationKey } from '@suite/intl';
import { type DeviceRootState } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { type DiscoveryRootState, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { SidebarBanner } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { type DesktopUpdateRootState } from '../desktopUpdateReducer';
import { selectUpdateStatus } from './selectUpdateStatus';
import {
    type UpdateStatus,
    type UpdateStatusDevice,
    type UpdateStatusSuite,
    isSuiteUpdateInstallable,
    mapDeviceUpdateToClick,
    mapSuiteUpdateToClick,
    mapUpdateStatusToIcon,
} from './updateQuickActionTypes';

const mapDeviceUpdateStatusToTranslation: Record<UpdateStatusDevice, TranslationKey | null> = {
    disconnected: null,
    'up-to-date': null,
    'update-available': 'TR_QUICK_ACTION_UPDATE_POPOVER_TREZOR_UPDATE_AVAILABLE',
};

const mapSuiteUpdateStatusToHeaderTranslation: Record<UpdateStatusSuite, TranslationKey | null> = {
    'update-downloaded-auto-restart-to-update':
        'TR_QUICK_ACTION_UPDATE_POPOVER_APP_HAS_BEEN_UPDATED',
    'update-downloaded-manual': 'TR_QUICK_ACTION_UPDATE_POPOVER_APP_DOWNLOADED',
    'up-to-date': null,
    'update-available': 'TR_QUICK_ACTION_UPDATE_POPOVER_APP_UPDATE_AVAILABLE',
    'os-not-supported': null,
};

const mapSuiteUpdateStatusToCallToActionTranslation: Record<UpdateStatus, TranslationKey | null> = {
    disconnected: null,
    'up-to-date': null,
    'update-available': 'TR_QUICK_ACTION_UPDATE_POPOVER_CLICK_TO_START_UPDATE',
    'update-downloaded-auto-restart-to-update':
        'TR_QUICK_ACTION_UPDATE_POPOVER_CLICK_TO_RESTART_AND_UPDATE',
    'update-downloaded-manual': 'TR_QUICK_ACTION_UPDATE_POPOVER_CLICK_TO_START_UPDATE',
    'os-not-supported': null,
};

type UpdateNotificationBannerRootState = DesktopUpdateRootState &
    DeviceRootState &
    DiscoveryRootState;

export const selectShouldShowUpdateNotificationBanner = (
    state: UpdateNotificationBannerRootState,
    deviceKey: DeviceKey | undefined,
) => {
    if (selectHasRunningDiscovery(state, deviceKey)) {
        return false;
    }

    const { updateStatusDevice, updateStatusSuite } = selectUpdateStatus(state, deviceKey);

    const isUpdateAvailable =
        isSuiteUpdateInstallable(updateStatusSuite) ||
        !['up-to-date', 'disconnected'].includes(updateStatusDevice);

    return isUpdateAvailable;
};

type UpdateNotificationBannerProps = {
    deviceKey: DeviceKey | undefined;
    onDismiss: () => void;
};

export const UpdateNotificationBanner = ({
    deviceKey,
    onDismiss,
}: UpdateNotificationBannerProps) => {
    const { dispatch } = useServices(injectDispatch);
    const updateStatusData: {
        updateStatus: UpdateStatus;
        updateStatusDevice: UpdateStatusDevice;
        updateStatusSuite: UpdateStatusSuite;
    } = useSelector((state: UpdateNotificationBannerRootState) =>
        selectUpdateStatus(state, deviceKey),
    );

    const { updateStatus, updateStatusDevice, updateStatusSuite } = updateStatusData;

    const shouldUseSuiteUpdateStatus = isSuiteUpdateInstallable(updateStatusSuite);

    const translationHeader = shouldUseSuiteUpdateStatus
        ? mapSuiteUpdateStatusToHeaderTranslation[updateStatusSuite]
        : mapDeviceUpdateStatusToTranslation[updateStatusDevice];

    const translationCallToAction =
        mapSuiteUpdateStatusToCallToActionTranslation[
            shouldUseSuiteUpdateStatus ? updateStatusSuite : updateStatusDevice
        ];

    if (translationHeader === null || translationCallToAction === null) {
        return null;
    }

    const handleClose = () => {
        onDismiss();
    };

    const handleOnClick = () => {
        const onClick = shouldUseSuiteUpdateStatus
            ? mapSuiteUpdateToClick[updateStatusSuite]
            : mapDeviceUpdateToClick[updateStatusDevice];

        if (onClick !== null) {
            onClick({ dispatch });
            handleClose();
        }
    };

    return (
        <SidebarBanner
            animate={['drop', 'shake']}
            ctaLabel={<Translation id={translationCallToAction} />}
            closeLabel={<Translation id="TR_DISMISS" />}
            heading={<Translation id={translationHeader} />}
            icon={mapUpdateStatusToIcon[updateStatus]}
            onClick={handleOnClick}
            onClose={handleClose}
            data-testid="@notification/update-notification-banner"
        />
    );
};
