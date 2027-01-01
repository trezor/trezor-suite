import { events, injectDesktopAnalytics } from '@suite/analytics';
import { toggleConnectionModal } from '@suite/device';
import { Translation } from '@suite/intl';
import { bluetoothActions, selectAdapterStatus } from '@suite-common/bluetooth';
import { PORTFOLIO_TRACKER_DEVICE_ID, selectDevices } from '@suite-common/device';
import * as deviceUtils from '@suite-common/suite-utils';
import { Button, Column } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { TrezorDevicesIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import { type ForegroundAppProps } from '#src/types/suite';

import { DeviceItem } from './DeviceItem/DeviceItem';
import { SwitchDeviceModal } from './SwitchDeviceModal';
import { WatchOnlyWalletItem } from './WatchOnlyWalletItem';

export const SwitchDeviceContent = ({ cancelable, onCancel }: ForegroundAppProps) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const bluetoothAdapterStatus = useSelector(selectAdapterStatus);
    const devices = useSelector(selectDevices);

    const trezorDevices = devices.filter(({ id }) => id !== PORTFOLIO_TRACKER_DEVICE_ID);
    const sortedDevices = deviceUtils.getFirstDeviceInstance(trezorDevices, {
        sortingFn: deviceUtils.sortDevicesForDeviceList,
    });

    const openDeviceConnectionModal = () => {
        dispatch(toggleConnectionModal());

        if (bluetoothAdapterStatus === 'enabled') {
            dispatch(bluetoothActions.enableAutoConnect());
        }

        analytics.report({
            type: events.deviceConnectionConnectButtonEvent.name,
            payload: {
                option: 'dropdown',
            },
        });

        onCancel();
    };

    return (
        <Column gap={12}>
            {sortedDevices.map(device => (
                <DeviceItem
                    key={`${device.path}-${device.id}-${device.instance}`}
                    device={device}
                    instances={deviceUtils.getDeviceInstances(device, devices)}
                    onCancel={cancelable ? onCancel : undefined}
                />
            ))}
            <WatchOnlyWalletItem onCancel={cancelable ? onCancel : undefined} />
            <Button
                intent="neutral"
                priority="secondary"
                iconLeft={TrezorDevicesIcon}
                isFloating
                width="100%"
                size="large"
                onClick={openDeviceConnectionModal}
            >
                <Translation id="TR_CONNECT_DEVICE" />
            </Button>
        </Column>
    );
};

export const SwitchDevice = ({ cancelable, onCancel }: ForegroundAppProps) => (
    <SwitchDeviceModal isAnimationEnabled onCancel={cancelable ? onCancel : undefined}>
        <SwitchDeviceContent cancelable={cancelable} onCancel={onCancel} />
    </SwitchDeviceModal>
);
