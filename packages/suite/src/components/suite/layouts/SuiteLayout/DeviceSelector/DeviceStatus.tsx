import { Translation, useTranslation } from '@suite/intl';
import { PORTFOLIO_TRACKER_DEVICE_ID } from '@suite-common/device';
import { type TrezorDevice } from '@suite-common/suite-types';
import { Icon, Row, ShortcutBadge, TOOLTIP_DELAY_LONG, Tooltip } from '@trezor/components';
import { type DeviceModelInternal, getDeviceColorVariant } from '@trezor/device-utils';
import { EyeIcon } from '@trezor/icons';
import { RotateDeviceImage } from '@trezor/product-components';

import { DeviceConnectionText } from '#src/views/suite/SwitchDevice/DeviceItem/DeviceConnectionText';
import { DeviceDetail } from '#src/views/suite/SwitchDevice/DeviceItem/DeviceDetail';
import { DeviceStatusText } from '#src/views/suite/SwitchDevice/DeviceItem/DeviceStatusText';

type DeviceStatusProps = {
    deviceModel: DeviceModelInternal;
    deviceNeedsRefresh?: boolean;
    device?: TrezorDevice;
    forceConnectionInfo?: boolean;
    isDeviceDetailVisible?: boolean;
    isSwitchShortcutVisible?: boolean;
};

export const DeviceStatus = ({
    deviceModel,
    deviceNeedsRefresh = false,
    device,
    forceConnectionInfo = false,
    isDeviceDetailVisible = true,
    isSwitchShortcutVisible = true,
}: DeviceStatusProps) => {
    const { translationString } = useTranslation();
    const isWatchOnlyWallet = device?.id === PORTFOLIO_TRACKER_DEVICE_ID;

    // Not looked up by id: unacquired and bootloader devices don't have one.
    const deviceLabel = isWatchOnlyWallet
        ? translationString('TR_WATCH_ONLY_WALLET')
        : device?.features?.label || device?.name || '';

    const image = (
        <Row justifyContent="center" width={24} opacity={deviceNeedsRefresh ? 0.4 : 1}>
            {device && !isWatchOnlyWallet && (
                <RotateDeviceImage
                    deviceModel={deviceModel}
                    deviceColor={getDeviceColorVariant(device)}
                    height={34}
                />
            )}
            {isWatchOnlyWallet && (
                <Icon as={EyeIcon} size={24} intent="neutral" priority="secondary" />
            )}
        </Row>
    );

    const content = device && (
        <DeviceDetail label={deviceLabel}>
            {isWatchOnlyWallet ? (
                <DeviceConnectionText icon={EyeIcon} priority="secondary">
                    <Translation id="TR_WATCH_ONLY_WALLET_STATUS" />
                </DeviceConnectionText>
            ) : (
                <DeviceStatusText
                    device={device}
                    forceConnectionInfo={forceConnectionInfo}
                    deviceNeedsRefresh={deviceNeedsRefresh}
                />
            )}
        </DeviceDetail>
    );

    return (
        <>
            {isDeviceDetailVisible ? (
                <Row justifyContent="space-between" gap={12} overflow="hidden">
                    {image}
                    {content}
                </Row>
            ) : (
                <Row justifyContent="center">
                    <Tooltip
                        cursor="inherit"
                        placement="right"
                        delayShow={TOOLTIP_DELAY_LONG}
                        content={
                            <Row gap={16} alignItems="center">
                                {content}
                                {isSwitchShortcutVisible && (
                                    <ShortcutBadge shortcut={['ALT', 'KEY_W']} />
                                )}
                            </Row>
                        }
                    >
                        {image}
                    </Tooltip>
                </Row>
            )}
        </>
    );
};
