import { Translation } from '@suite/intl';
import {
    connectPopupCallInnerThunk,
    connectPopupFinishCallThunk,
    isDeviceReconnectError,
    selectConnectPopupCall,
} from '@suite-common/connect-popup';
import {
    type DeviceRootState,
    selectDeviceByKey,
    selectDevices,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { Card, Column, H3, Icon, Modal, Paragraph, Row } from '@trezor/components';
import { UI_EVENTS } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { WarningIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { ConnectCallSource } from '#src/components/suite/ConnectCallSource';
import { ConnectModalBackdrop } from '#src/components/suite/ConnectModalBackdrop';
import { useDiscovery } from '#src/hooks/suite/useDiscovery';
import { useOpenSuiteDesktop } from '#src/hooks/suite/useOpenSuiteDesktop';
import { useSelector } from '#src/hooks/suite/useSelector';
import { selectPrerequisite } from '#src/selectors/suite/suiteSelectors';
import { SwitchDeviceContent } from '#src/views/suite/SwitchDevice/SwitchDevice';

export const ConnectSelectDeviceModal = () => {
    const { dispatch } = useServices(injectDispatch);
    const popupCall = useSelector(selectConnectPopupCall);
    const devices = useSelector(selectDevices);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const selectedDevice = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectedDeviceKey),
    );
    const hasConnectedDevice = devices.some(d => d.connected);
    const selectedDeviceConnected = selectedDevice?.connected;
    const { isDiscoveryRunning } = useDiscovery();
    const isLoading = isDiscoveryRunning;

    const onCancel = () => {
        dispatch(connectPopupFinishCallThunk());
    };
    const onResume = () => {
        if (popupCall?.state === 'call-error')
            dispatch(
                connectPopupCallInnerThunk({
                    ...popupCall,
                    payload: {
                        ...popupCall.payload,
                        // override previously selected device
                        device: selectedDevice,
                    },
                }),
            );
    };

    return (
        <ConnectModalBackdrop>
            <Modal.ModalBase
                intent="brand"
                width={400}
                onCancel={onCancel}
                heading={
                    <Translation
                        id={
                            hasConnectedDevice
                                ? 'TR_SELECT_TREZOR_TO_CONTINUE'
                                : 'TR_CONNECT_UNLOCK_YOUR_DEVICE'
                        }
                    />
                }
                bottomContent={
                    selectedDeviceConnected && (
                        <Modal.Button onClick={onResume} size="medium" isLoading={isLoading}>
                            <Translation id="TR_CONTINUE" />
                        </Modal.Button>
                    )
                }
            >
                <Column gap={8}>
                    <ConnectCallSource />
                    <SwitchDeviceContent cancelable={false} onCancel={() => {}} />
                </Column>
            </Modal.ModalBase>
        </ConnectModalBackdrop>
    );
};

export const ConnectErrorModal = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { dispatch } = useServices(injectDispatch);
    const popupCall = useSelector(selectConnectPopupCall);
    const prerequisite = useSelector(state => selectPrerequisite(state, selectedDeviceKey));
    const handleOpenSuite = useOpenSuiteDesktop();

    const onFinish = () => {
        dispatch(connectPopupFinishCallThunk());
    };

    if (!popupCall || (popupCall?.state !== 'error' && popupCall?.state !== 'call-error'))
        return null;

    const isCancelled =
        popupCall.error?.code === 'Method_Cancel' ||
        popupCall.error?.code === 'Method_Interrupted' ||
        popupCall.error?.code === 'Failure_ActionCancelled';
    const isDeviceReconnect = isDeviceReconnectError(popupCall.error?.code);
    const isNoTransportError = prerequisite === 'no-transport';

    if (isDeviceReconnect && (!prerequisite || prerequisite === 'device-disconnected'))
        return <ConnectSelectDeviceModal />;

    const getIconIntent = () => {
        if (isCancelled) return 'warning';

        return 'critical';
    };
    const getTitle = () => {
        if (isCancelled) return <Translation id="TR_CANCELLED" />;

        return <Translation id="TR_ERROR" />;
    };
    const getSubtitle = () => {
        if (isCancelled) return null;
        if (isNoTransportError) return <Translation id="TR_NO_TRANSPORT" />;

        return <Translation id="TR_CONNECT_ERROR_GENERIC_DESCRIPTION" />;
    };
    const getErrorText = () => {
        if (isCancelled) return <Translation id="TR_CONNECT_ERROR_CANCELED" />;
        if (isNoTransportError) return <Translation id="TR_BRIDGE_NEEDED_DESCRIPTION" />;

        if (popupCall.error?.code === 'Handshake_Error') {
            if (popupCall.error.message === 'popup-blocked')
                return <Translation id="TR_CONNECT_ERROR_POPUP_BLOCKED" />;
            if (
                popupCall.error.message === 'handshake-timeout' ||
                popupCall.error.message === 'iframe-timeout'
            )
                return <Translation id="TR_CONNECT_ERROR_HANDSHAKE_TIMEOUT" />;
            if (popupCall.error.message === 'iframe-blocked')
                return <Translation id="TR_CONNECT_ERROR_IFRAME_BLOCKED" />;
            if (popupCall.error.message === 'env-not-supported')
                return <Translation id="TR_CONNECT_ERROR_ENV_NOT_SUPPORTED" />;
            if (popupCall.error.message === 'storage-access-denied')
                return <Translation id="TR_CONNECT_ERROR_STORAGE_ACCESS_DENIED" />;

            return <Translation id="TR_CONNECT_ERROR_GENERIC_DESCRIPTION" />;
        }

        if (popupCall.error?.message === UI_EVENTS.DEVICE_IN_BOOTLOADER)
            return <Translation id="TR_DEVICE_IN_BOOTLOADER" />;
        if (popupCall.error?.message === UI_EVENTS.DEVICE_SEEDLESS)
            return <Translation id="TR_YOUR_DEVICE_IS_SEEDLESS" />;
        if (popupCall.error?.message === UI_EVENTS.DEVICE_NOT_INITIALIZED)
            return <Translation id="TR_DEVICE_NOT_INITIALIZED" />;
        if (popupCall.error?.message === UI_EVENTS.FIRMWARE_NOT_INSTALLED)
            return <Translation id="TR_NO_FIRMWARE" />;
        if (popupCall.error?.message === UI_EVENTS.FIRMWARE_NOT_SUPPORTED)
            return <Translation id="TR_UNSUPPORTED_COINS_DESCRIPTION" />;
        if (popupCall.error?.message === UI_EVENTS.FIRMWARE_OLD)
            return <Translation id="TR_FIRMWARE_UPDATE_REQUIRED_EXPLAINED" />;
        if (popupCall.error?.message) return popupCall.error.message;

        return <Translation id="TR_UNKNOWN_ERROR_SEE_CONSOLE" />;
    };

    return (
        <ConnectModalBackdrop>
            <Modal.ModalBase
                intent="brand"
                bottomContent={
                    <>
                        {isNoTransportError && (
                            <Modal.Button size="medium" onClick={handleOpenSuite}>
                                <Translation id="TR_OPEN_TREZOR_SUITE_DESKTOP" />
                            </Modal.Button>
                        )}
                        <Modal.Button
                            intent="neutral"
                            priority="secondary"
                            onClick={onFinish}
                            size="medium"
                        >
                            <Translation id="TR_CLOSE" />
                        </Modal.Button>
                    </>
                }
            >
                <Column gap={8}>
                    <Row alignItems="center" gap={12}>
                        <Icon as={WarningIcon} size={32} intent={getIconIntent()} />
                        <H3 intent={isCancelled ? 'warning' : 'critical'}>{getTitle()}</H3>
                    </Row>
                    <ConnectCallSource />
                    <Paragraph>{getSubtitle()}</Paragraph>

                    <Card margin={{ top: 16 }} data-testid="@connect-popup-error/message">
                        {getErrorText()}
                    </Card>
                </Column>
            </Modal.ModalBase>
        </ConnectModalBackdrop>
    );
};
