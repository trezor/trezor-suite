import { type ReactNode, useEffect, useState } from 'react';

import { selectHasSeenDisconnectTooltip, setFlag } from '@suite/flags';
import { Translation } from '@suite/intl';
import { SettingsAnchor, gotoThunk } from '@suite/router';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import type { AcquiredDevice, DeviceKey, TrezorDevice } from '@suite-common/suite-types';
import * as deviceUtils from '@suite-common/suite-utils';
import {
    Button,
    Column,
    Icon,
    type IconComponent,
    List,
    Paragraph,
    Row,
    Tooltip,
} from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { DEFAULT_FLAGSHIP_MODEL } from '@trezor/device';
import { EjectIcon } from '@trezor/icons';
import { mapTrezorModelToIcon } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import {
    addDeviceIdToSeenDisconnectNotification,
    setRecentlyDisconnectedDevice,
} from '#src/actions/suite/suiteActions';
import { useSelector } from '#src/hooks/suite/useSelector';
import { selectRecentlyDisconnectedDevice } from '#src/selectors/suite/suiteSelectors';
import type { ForegroundAppProps } from '#src/types/suite';

import { CardWithDevice } from '../CardWithDevice';
import { AddWalletButton } from './AddWalletButton';
import { WalletInstance } from './WalletInstance';

type DeviceItemProps = {
    device: TrezorDevice;
    instances: AcquiredDevice[];
    onCancel?: ForegroundAppProps['onCancel'];
    selectedDeviceKey: DeviceKey | undefined;
};

type ListItemProps = { children: ReactNode; icon: IconComponent };

const ListItem = ({ children, icon }: ListItemProps) => (
    <List.Item bulletComponent={<Icon as={icon} intent="neutral" priority="secondary" size={20} />}>
        <Paragraph
            typographyStyle="body-md"
            intent="neutral"
            priority="secondary"
            textWrap="pretty"
        >
            {children}
        </Paragraph>
    </List.Item>
);

export const DeviceItem = ({ device, instances, onCancel, selectedDeviceKey }: DeviceItemProps) => {
    const { dispatch } = useServices(injectDispatch);
    const selectedDevice = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectedDeviceKey),
    );
    const deviceId = selectedDevice?.id;
    const recentlyDisconnectedDevice = useSelector(selectRecentlyDisconnectedDevice);
    const hasSeenDisconnectTooltip = useSelector(selectHasSeenDisconnectTooltip);
    const [showTooltip, setShowTooltip] = useState(false);
    const deviceModelInternal = device.features?.internal_model || DEFAULT_FLAGSHIP_MODEL;
    const instancesWithState = instances.filter(i => i.state);

    useEffect(() => {
        if (recentlyDisconnectedDevice === device.id) {
            if (!device.connected && !hasSeenDisconnectTooltip) {
                setShowTooltip(true);
            } else {
                dispatch(setRecentlyDisconnectedDevice(null));
                setShowTooltip(false);
            }
        } else {
            setShowTooltip(false);
        }
    }, [
        recentlyDisconnectedDevice,
        device.id,
        device.connected,
        hasSeenDisconnectTooltip,
        dispatch,
    ]);

    const onTooltipClose = () => {
        setShowTooltip(false);
        dispatch(setRecentlyDisconnectedDevice(null));
        dispatch(setFlag({ key: 'hasSeenDisconnectTooltip', value: true }));

        if (deviceId) {
            dispatch(addDeviceIdToSeenDisconnectNotification(deviceId));
        }
    };

    return (
        <CardWithDevice
            onCancel={onCancel}
            device={device}
            actions={null} // Do not show close button
        >
            <Column gap={8}>
                {instancesWithState.length > 0 && (
                    <Column gap={8}>
                        {instancesWithState.map((instance, index) => (
                            <Tooltip
                                content={
                                    <Column
                                        padding={{
                                            horizontal: 12,
                                            vertical: 8,
                                        }}
                                        gap={16}
                                    >
                                        <Paragraph
                                            typographyStyle="body-md-strong"
                                            textWrap="balance"
                                        >
                                            <Translation id="TR_DEVICE_DISCONNECTED_TOOLTIP_TITLE" />
                                        </Paragraph>
                                        <List bulletGap={12}>
                                            <ListItem icon={EjectIcon}>
                                                <Translation id="TR_DEVICE_DISCONNECTED_TOOLTIP_ITEM_1" />
                                            </ListItem>
                                            <ListItem
                                                icon={mapTrezorModelToIcon[deviceModelInternal]}
                                            >
                                                <Translation id="TR_DEVICE_DISCONNECTED_TOOLTIP_ITEM_2" />
                                            </ListItem>
                                        </List>
                                        <Row gap={12} margin={{ top: 8 }} flexWrap="wrap">
                                            <Button
                                                size="small"
                                                onClick={() => {
                                                    onTooltipClose();
                                                    onCancel?.();
                                                }}
                                            >
                                                <Translation id="TR_DEVICE_DISCONNECTED_TOOLTIP_BUTTON_PRIMARY" />
                                            </Button>
                                            <Button
                                                size="small"
                                                intent="neutral"
                                                priority="secondary"
                                                onClick={() => {
                                                    onTooltipClose();
                                                    dispatch(
                                                        gotoThunk({
                                                            routeName: 'settings-index',
                                                            anchor: SettingsAnchor.AutoEject,
                                                        }),
                                                    );
                                                }}
                                            >
                                                <Translation id="TR_DEVICE_DISCONNECTED_TOOLTIP_BUTTON_SECONDARY" />
                                            </Button>
                                        </Row>
                                    </Column>
                                }
                                key={`${instance.id}-${instance.instance}-${instance.state}`}
                                isOpen={showTooltip && index === 0}
                                width="100%"
                                placement="right-start"
                                offset={30}
                            >
                                <WalletInstance
                                    instance={instance}
                                    selectedDeviceKey={selectedDeviceKey}
                                    isSelected={deviceUtils.isSelectedInstance(
                                        selectedDevice,
                                        instance,
                                    )}
                                    index={index}
                                    onCancel={onCancel}
                                />
                            </Tooltip>
                        ))}
                    </Column>
                )}
                <AddWalletButton device={device} instances={instances} onCancel={onCancel} />
            </Column>
        </CardWithDevice>
    );
};
