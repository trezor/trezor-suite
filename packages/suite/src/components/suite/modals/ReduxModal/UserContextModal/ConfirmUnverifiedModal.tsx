import { useEffect } from 'react';

import { type Dispatch, type UnknownAction } from '@reduxjs/toolkit';
import { type ThunkDispatch } from 'redux-thunk';

import { useDevice } from '@suite/device';
import { Translation, type TranslationKey } from '@suite/intl';
import { closeModal } from '@suite/modal';
import { selectDeviceLabelOrName, selectSelectedDeviceKey } from '@suite-common/device';
import { H3, Modal, Paragraph, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { ShieldWarningIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { applySettingsThunk } from '#src/actions/settings/deviceSettingsActions';
import { type ShowXpubThunkState } from '#src/actions/wallet/publicKeyActions';
import { useSelector } from '#src/hooks/suite/useSelector';

interface ConfirmUnverifiedModalProps {
    action: {
        event: () => (dispatch: Dispatch<UnknownAction>) => void;
        title: TranslationKey;
        closeAfterEventTriggered?: boolean;
    };
    verifyProcess?: () => (
        dispatch: ThunkDispatch<ShowXpubThunkState, unknown, UnknownAction>,
        getState: () => ShowXpubThunkState,
    ) => Promise<void>;
    warningText: TranslationKey;
}

export const ConfirmUnverifiedModal = ({
    action,
    warningText,
    verifyProcess,
}: ConfirmUnverifiedModalProps) => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const deviceLabel = useSelector(state => selectDeviceLabelOrName(state, selectedDeviceKey));
    const { device } = useDevice(selectedDeviceKey);
    const { dispatch } = useServices(injectDispatch);
    const { isLocked } = useDevice(selectedDeviceKey);

    const isDeviceLocked = isLocked();
    const isPassphraseRequired = device?.connected && !device.available;
    const deviceStatus = isPassphraseRequired
        ? 'TR_DEVICE_LABEL_IS_UNAVAILABLE'
        : 'TR_DEVICE_LABEL_IS_NOT_CONNECTED';
    const description = isPassphraseRequired
        ? 'TR_PLEASE_ENABLE_PASSPHRASE'
        : 'TR_PLEASE_CONNECT_YOUR_DEVICE';

    const handleClose = () => dispatch(closeModal());
    const handleEvent = () => {
        dispatch(action.event());

        if (action.closeAfterEventTriggered) {
            handleClose();
        }
    };

    const enablePassphraseAndContinue = async () => {
        if (!device?.available) {
            await dispatch(
                applySettingsThunk({ use_passphrase: true, deviceKey: selectedDeviceKey }),
            );
        }
    };

    // Device connected while the modal is open -> switch to verification modal.
    useEffect(() => {
        if (device?.connected && verifyProcess) {
            dispatch(verifyProcess());
        }
    }, [device?.connected, dispatch, verifyProcess]);

    return (
        <Modal
            intent="warning"
            width={600}
            icon={ShieldWarningIcon}
            onCancel={handleClose}
            bottomContent={
                <>
                    <Modal.Button intent="warning" onClick={handleEvent}>
                        <Translation id={action.title} />
                    </Modal.Button>
                    {isPassphraseRequired && (
                        <Tooltip
                            isActive={isDeviceLocked}
                            content={
                                <Translation id="TR_SETTINGS_DEVICE_BANNER_TITLE_REMEMBERED" />
                            }
                        >
                            <Modal.Button
                                intent="brand"
                                onClick={enablePassphraseAndContinue}
                                isDisabled={isDeviceLocked}
                            >
                                <Translation id="TR_ACCOUNT_ENABLE_PASSPHRASE" />
                            </Modal.Button>
                        </Tooltip>
                    )}
                    <Modal.Button onClick={handleClose} intent="neutral" priority="secondary">
                        <Translation id="TR_DISMISS" />
                    </Modal.Button>
                </>
            }
        >
            <H3>
                <Translation id={deviceStatus} values={{ deviceLabel }} />
            </H3>
            <Paragraph>
                <Translation
                    id={warningText}
                    values={{ claim: <Translation id={description} /> }}
                />
            </Paragraph>
        </Modal>
    );
};
