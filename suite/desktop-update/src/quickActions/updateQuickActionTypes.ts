import { SettingsAnchor, gotoThunk } from '@suite/router';
import { type IconComponent, type UIIntent } from '@trezor/components';
import {
    ArrowDownIcon,
    ArrowsClockwiseFilledIcon,
    CheckIcon,
    PlugsIcon,
    WarningIcon,
} from '@trezor/icons';
import { type Dispatch } from '@trezor/redux-utils';

import { installUpdateThunk } from '../desktopUpdateActionsThunks';
import { desktopUpdateActions } from '../desktopUpdateReducer';

export type UpdateStatusDevice = 'up-to-date' | 'update-available' | 'disconnected';

export type UpdateStatusSuite =
    | 'up-to-date'
    | 'update-available'
    | 'update-downloaded-manual'
    | 'update-downloaded-auto-restart-to-update'
    | 'os-not-supported';

export type UpdateStatus = UpdateStatusDevice | UpdateStatusSuite;

/**
 * The user cannot install an update their OS does not support, so it gives way to updates they can install.
 */
export const isSuiteUpdateInstallable = (updateStatusSuite: UpdateStatusSuite) =>
    updateStatusSuite !== 'up-to-date' && updateStatusSuite !== 'os-not-supported';

export const mapUpdateStatusToIcon: Record<UpdateStatus, IconComponent> = {
    disconnected: PlugsIcon, // Todo: better icon
    'update-downloaded-manual': ArrowDownIcon,
    'update-downloaded-auto-restart-to-update': ArrowsClockwiseFilledIcon,
    'up-to-date': CheckIcon,
    'update-available': ArrowDownIcon,
    'os-not-supported': WarningIcon,
};

export const mapUpdateStatusToIntent: Record<UpdateStatus, UIIntent> = {
    disconnected: 'neutral',
    'update-downloaded-manual': 'info',
    'update-downloaded-auto-restart-to-update': 'info',
    'up-to-date': 'brand',
    'update-available': 'explore',
    'os-not-supported': 'warning',
};

type OnClickCallback = ((params: { dispatch: Dispatch }) => void) | null;

export const mapDeviceUpdateToClick: Record<UpdateStatusDevice, OnClickCallback> = {
    disconnected: null,
    'up-to-date': null,
    'update-available': ({ dispatch }) => dispatch(gotoThunk({ routeName: 'firmware-index' })),
};

export const mapSuiteUpdateToClick: Record<UpdateStatusSuite, OnClickCallback> = {
    'up-to-date': null,
    'update-downloaded-auto-restart-to-update': ({ dispatch }) =>
        dispatch(installUpdateThunk({ installNow: true })),
    'update-downloaded-manual': ({ dispatch }) =>
        dispatch(desktopUpdateActions.setIsUpdateModalVisible(true)),
    'update-available': ({ dispatch }) =>
        dispatch(desktopUpdateActions.setIsUpdateModalVisible(true)),
    'os-not-supported': ({ dispatch }) =>
        dispatch(
            gotoThunk({ routeName: 'settings-index', anchor: SettingsAnchor.VersionWithUpdate }),
        ),
};
