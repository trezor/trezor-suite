import { type JSX } from 'react';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { Anchor, SettingsAnchor } from '@suite/router';
import { type DeviceKey } from '@suite-common/suite-types';
import { Icon, SelectBar, Tooltip } from '@trezor/components';
import { type DisplayRotation as DisplayRotationType, PROTO } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { DeviceModelInternal } from '@trezor/device-utils';
import { ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon, ArrowUpIcon } from '@trezor/icons';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { applySettingsThunk } from '#src/actions/settings/deviceSettingsActions';

type Rotation = { label: JSX.Element; value: DisplayRotationType };

const DISPLAY_ROTATIONS: Array<Rotation> = [
    {
        label: (
            <Tooltip content={<Translation id="TR_NORTH" />} cursor="pointer">
                <Icon as={ArrowUpIcon} />
            </Tooltip>
        ),

        value: 'North',
    },
    {
        label: (
            <Tooltip content={<Translation id="TR_EAST" />} cursor="pointer">
                <Icon as={ArrowLeftIcon} />
            </Tooltip>
        ),

        value: 'East',
    },
    {
        label: (
            <Tooltip content={<Translation id="TR_SOUTH" />} cursor="pointer">
                <Icon as={ArrowDownIcon} />
            </Tooltip>
        ),

        value: 'South',
    },
    {
        label: (
            <Tooltip content={<Translation id="TR_WEST" />} cursor="pointer">
                <Icon as={ArrowRightIcon} />
            </Tooltip>
        ),

        value: 'West',
    },
];

// features.display_rotation cannot be used to determine support because can be defined for devices not supporting rotation (e.g. T3B1).
const DEVICES_SUPPORTING_ROTATION = [DeviceModelInternal.T2T1, DeviceModelInternal.T3T1];

interface DisplayRotationProps {
    deviceKey: DeviceKey | undefined;
    isDeviceLocked: boolean;
}

export const DisplayRotation = ({ deviceKey, isDeviceLocked }: DisplayRotationProps) => {
    const { device } = useDevice(deviceKey);
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const isSupported =
        device?.features !== undefined &&
        DEVICES_SUPPORTING_ROTATION.includes(device.features.internal_model);

    if (!isSupported) {
        return null;
    }

    const currentRotation = device?.features?.display_rotation;

    return (
        <Anchor anchorId={SettingsAnchor.DisplayRotation}>
            {({ anchorId, anchorRef, shouldHighlight }) => (
                <SectionItem
                    data-testid={anchorId}
                    ref={anchorRef}
                    shouldHighlight={shouldHighlight}
                    title={<Translation id="TR_DEVICE_SETTINGS_DISPLAY_ROTATION" />}
                    actions={
                        <Tooltip
                            isActive={isDeviceLocked}
                            content={
                                <Translation id="TR_SETTINGS_DEVICE_BANNER_TITLE_REMEMBERED" />
                            }
                        >
                            <SelectBar
                                isDisabled={isDeviceLocked}
                                data-testid="@settings/device/rotation-button"
                                selectedOption={currentRotation ?? undefined}
                                options={DISPLAY_ROTATIONS}
                                size="small"
                                onChange={(value: DisplayRotationType) => {
                                    dispatch(
                                        applySettingsThunk({ display_rotation: value, deviceKey }),
                                    );
                                    analytics.report({
                                        type: events.settingsDeviceChangeOrientationEvent.name,
                                        payload: {
                                            value: PROTO.Enum_DisplayRotation[value],
                                        },
                                    });
                                }}
                            />
                        </Tooltip>
                    }
                />
            )}
        </Anchor>
    );
};
