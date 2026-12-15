import {
    BackupFailed,
    BackupRecoverySeed,
    CreateWalletBackup,
    MultiShareBackup,
} from '@suite/backup';
import { setConnectionModal, useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { ContextMessage } from '@suite/message-system';
import { isRecoveryInProgress } from '@suite/recovery';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { selectIsDeviceAuthenticityCheckSupported } from '@suite-common/device-authenticity';
import { Context } from '@suite-common/message-system';
import { type TrezorDevice } from '@suite-common/suite-types';
import { getIsDeviceRemembered } from '@suite-common/suite-utils';
import { Banner } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { isBitcoinOnlyDevice } from '@trezor/device-utils';
import {
    GhostIcon,
    GraduationCapIcon,
    NewspaperIcon,
    PaletteIcon,
    PasswordIcon,
    PlugsIcon,
    PuzzlePieceIcon,
    ShieldCheckIcon,
    ShieldWarningIcon,
    TrezorLogoIcon,
} from '@trezor/icons';
import { SettingsSection } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';
import {
    AuthenticateDevice,
    AutoLock,
    Brightness,
    ChangeLanguage,
    ChangePin,
    CheckRecoverySeed,
    CustomFirmware,
    DeviceAuthenticityOptOut,
    DeviceBanner,
    DeviceLabel,
    DeviceTutorial,
    DisplayRotation,
    FirmwareAuthenticityChecks,
    FirmwareTypeChange,
    FirmwareVersion,
    ForgetDevice,
    HapticFeedback,
    Homescreen,
    NoDeviceEshopSettingsBanner,
    Passphrase,
    PinProtection,
    SafetyChecks,
    SettingsLayout,
    ThpAutoconnect,
    WipeCode,
    WipeDevice,
    getHowToGetFromBootloaderInstructionsMap,
    selectHasActiveTransport,
    selectShouldShowNoDeviceEshopSettingsBanner,
    useIsContentBelowBreakpoint,
    useSelector,
} from '@trezor/suite';
import { breakpoints } from '@trezor/theme';

const deviceSettingsUnavailable = (device?: TrezorDevice) => {
    const wrongDeviceType = device?.type && ['unacquired', 'unreadable'].includes(device.type);
    const wrongDeviceMode =
        (device?.mode && ['seedless'].includes(device.mode)) ||
        (device?.features !== undefined && isRecoveryInProgress(device?.features));
    const firmwareUpdateRequired = device?.firmware === 'required';

    return wrongDeviceType || wrongDeviceMode || firmwareUpdateRequired;
};

export const SettingsDevicePage = () => {
    const { dispatch } = useServices(injectDispatch);
    const hasContentBelowTabletWidth = useIsContentBelowBreakpoint(breakpoints.tablet);
    const hasContentBelowLaptopWidth = useIsContentBelowBreakpoint(breakpoints.laptop);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { device, isLocked } = useDevice(selectedDeviceKey);
    const noTransportAvailable = !useSelector(selectHasActiveTransport);
    const deviceUnavailable = !device?.features;
    const isDeviceLocked = isLocked();
    const bootloaderMode = device?.mode === 'bootloader';
    const initializeMode = device?.mode === 'initialize';
    const isNormalMode = !bootloaderMode && !initializeMode;
    const deviceRemembered = getIsDeviceRemembered(device) && !device?.connected;
    const bitcoinOnlyDevice = isBitcoinOnlyDevice(device);
    const shouldShowNoDeviceEshopBanner = useSelector(selectShouldShowNoDeviceEshopSettingsBanner);
    const supportsDeviceAuthentication = useSelector(selectIsDeviceAuthenticityCheckSupported);

    if (noTransportAvailable || deviceSettingsUnavailable(device)) {
        return (
            <SettingsLayout>
                <DeviceBanner
                    deviceKey={selectedDeviceKey}
                    title={<Translation id="TR_SETTINGS_DEVICE_BANNER_TITLE_UNAVAILABLE" />}
                    description={
                        <Translation id="TR_SETTINGS_DEVICE_BANNER_DESCRIPTION_UNAVAILABLE" />
                    }
                />
            </SettingsLayout>
        );
    }

    if (deviceUnavailable) {
        return (
            <SettingsLayout>
                <DeviceBanner
                    deviceKey={selectedDeviceKey}
                    intent="info"
                    title={<Translation id="TR_SETTINGS_DEVICE_BANNER_TITLE_DISCONNECTED" />}
                    description={
                        <Translation id="TR_SETTINGS_DEVICE_BANNER_DESCRIPTION_DISCONNECTED" />
                    }
                    rightContent={
                        <Banner.Button onClick={() => dispatch(setConnectionModal(true))}>
                            <Translation id="TR_CONNECT" />
                        </Banner.Button>
                    }
                />
                {shouldShowNoDeviceEshopBanner && (
                    <SettingsSection
                        title={<Translation id="TR_TREZOR_WALLET" />}
                        hasContainer={false}
                        icon={TrezorLogoIcon}
                        hasVerticalLayout={hasContentBelowLaptopWidth}
                    >
                        <NoDeviceEshopSettingsBanner />
                    </SettingsSection>
                )}
            </SettingsLayout>
        );
    }

    const {
        unfinished_backup: unfinishedBackup,
        pin_protection: pinProtection,
        safety_checks: safetyChecks,
    } = device.features;

    const deviceModelInternal = device.features.internal_model;

    // because Device authenticity check is something you can (and have to) do on a device with FW but without seed
    const isSecuritySectionVisible =
        isNormalMode || (initializeMode && supportsDeviceAuthentication);

    const isThpDevice = device?.thp !== undefined;
    const isDeviceTutorialSupported = !device.unavailableCapabilities?.tutorial;

    const bootloaderDescription = getHowToGetFromBootloaderInstructionsMap({ deviceModelInternal });

    return (
        <SettingsLayout>
            <ContextMessage context={Context.getSettings('device')} />

            {bootloaderMode && (
                <DeviceBanner
                    deviceKey={selectedDeviceKey}
                    title={<Translation id="TR_SETTINGS_DEVICE_BANNER_TITLE_BOOTLOADER" />}
                    description={
                        bootloaderDescription !== null ? (
                            <Translation id={bootloaderDescription} />
                        ) : null
                    }
                />
            )}

            {deviceRemembered && (
                <DeviceBanner
                    deviceKey={selectedDeviceKey}
                    title={<Translation id="TR_SETTINGS_DEVICE_BANNER_TITLE_REMEMBERED" />}
                />
            )}

            {isNormalMode && (
                <SettingsSection
                    hasVerticalLayout={hasContentBelowTabletWidth}
                    title={<Translation id="TR_BACKUP" />}
                    icon={NewspaperIcon}
                >
                    {unfinishedBackup ? (
                        <BackupFailed />
                    ) : (
                        <>
                            <BackupRecoverySeed
                                deviceKey={device?.key}
                                isDeviceLocked={isDeviceLocked}
                            />
                            <MultiShareBackup
                                deviceKey={device?.key}
                                isDeviceLocked={isDeviceLocked}
                            />
                            <CheckRecoverySeed
                                deviceKey={device?.key}
                                isDeviceLocked={isDeviceLocked}
                            />
                            <CreateWalletBackup
                                deviceKey={device?.key}
                                isDeviceLocked={isDeviceLocked}
                            />
                        </>
                    )}
                </SettingsSection>
            )}

            <SettingsSection
                hasVerticalLayout={hasContentBelowTabletWidth}
                title={<Translation id="TR_PASSPHRASE" />}
                icon={PasswordIcon}
            >
                <Passphrase deviceKey={device?.key} isDeviceLocked={isDeviceLocked} />
            </SettingsSection>

            <SettingsSection
                hasVerticalLayout={hasContentBelowTabletWidth}
                title={<Translation id="TR_FIRMWARE" />}
                icon={PuzzlePieceIcon}
            >
                <FirmwareVersion deviceKey={device?.key} isDeviceLocked={isDeviceLocked} />
                {(!bootloaderMode || bitcoinOnlyDevice) && (
                    <FirmwareTypeChange deviceKey={device?.key} isDeviceLocked={isDeviceLocked} />
                )}
                <ChangeLanguage deviceKey={device?.key} isDeviceLocked={isDeviceLocked} />
            </SettingsSection>

            {isSecuritySectionVisible && (
                <SettingsSection
                    hasVerticalLayout={hasContentBelowTabletWidth}
                    title={<Translation id="TR_DEVICE_SECURITY" />}
                    icon={ShieldCheckIcon}
                >
                    {isNormalMode && (
                        <>
                            <PinProtection
                                deviceKey={device?.key}
                                isDeviceLocked={isDeviceLocked}
                            />
                            {pinProtection && <ChangePin isDeviceLocked={isDeviceLocked} />}
                            {safetyChecks && <SafetyChecks isDeviceLocked={isDeviceLocked} />}
                        </>
                    )}
                    {supportsDeviceAuthentication && (
                        <AuthenticateDevice isDeviceLocked={isDeviceLocked} />
                    )}
                </SettingsSection>
            )}

            {isNormalMode && (
                <SettingsSection
                    hasVerticalLayout={hasContentBelowTabletWidth}
                    title={<Translation id="TR_PERSONALIZATION" />}
                    icon={PaletteIcon}
                >
                    <DeviceLabel deviceKey={device?.key} isDeviceLocked={isDeviceLocked} />
                    <Homescreen deviceKey={device?.key} isDeviceLocked={isDeviceLocked} />
                    <DisplayRotation deviceKey={device?.key} isDeviceLocked={isDeviceLocked} />
                    <Brightness deviceKey={device?.key} isDeviceLocked={isDeviceLocked} />
                    <HapticFeedback deviceKey={device?.key} isDeviceLocked={isDeviceLocked} />
                    {pinProtection && (
                        <AutoLock deviceKey={device?.key} isDeviceLocked={isDeviceLocked} />
                    )}
                </SettingsSection>
            )}

            {isNormalMode && isDeviceTutorialSupported && (
                <SettingsSection
                    hasVerticalLayout={hasContentBelowTabletWidth}
                    title={<Translation id="TR_DEVICE_SETTINGS_TUTORIAL" />}
                    icon={GraduationCapIcon}
                >
                    <DeviceTutorial isDeviceLocked={isDeviceLocked} />
                </SettingsSection>
            )}

            <SettingsSection
                hasVerticalLayout={hasContentBelowTabletWidth}
                title={<Translation id="TR_DEVICE_CONNECTION" />}
                icon={PlugsIcon}
            >
                {isThpDevice && (
                    <ThpAutoconnect deviceKey={device?.key} isDeviceLocked={isDeviceLocked} />
                )}
                <ForgetDevice deviceKey={device?.key} />
            </SettingsSection>

            <SettingsSection
                hasVerticalLayout={hasContentBelowTabletWidth}
                title={<Translation id="TR_SETTINGS_ADVANCED" />}
                icon={ShieldWarningIcon}
            >
                <DeviceAuthenticityOptOut
                    isDeviceAuthenticityCheckSupported={supportsDeviceAuthentication}
                />
                <FirmwareAuthenticityChecks />
            </SettingsSection>

            <SettingsSection
                hasVerticalLayout={hasContentBelowTabletWidth}
                title={<Translation id="TR_ADVANCED" />}
                icon={GhostIcon}
            >
                <WipeDevice deviceKey={device?.key} isDeviceLocked={isDeviceLocked} />
                {isNormalMode && (
                    <WipeCode deviceKey={device?.key} isDeviceLocked={isDeviceLocked} />
                )}
                <CustomFirmware deviceKey={device?.key} />
            </SettingsSection>
        </SettingsLayout>
    );
};
