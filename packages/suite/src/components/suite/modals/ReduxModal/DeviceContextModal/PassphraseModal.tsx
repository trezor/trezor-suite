import { useCallback } from 'react';

import { selectIsDeviceInteractionModalActive } from '@suite/modal';
import { gotoThunk } from '@suite/router';
import {
    selectHasDevicePassphraseEntryCapability,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { type TrezorDevice } from '@suite-common/suite-types';
import {
    cancelDiscoveryThunk,
    selectDiscoveryByDevicePath,
    selectIsDiscoveryStatusConfirmEmptyPassphrase,
    submitPassphraseThunk,
} from '@suite-common/wallet-core';
import { UI_EVENTS } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import { PassphraseWalletExistsFlow } from './PassphraseWalletExistsFlow';
import { PassphraseWalletIsNotExistFlow } from './PassphraseWalletIsNotExistFlow';
import { DiscoveryLoader } from '../../ModalSwitcher/DiscoveryLoader';
import { PassphraseDuplicateModal } from '../UserContextModal/PassphraseDuplicateModal';
import { PassphraseMismatchModal } from '../UserContextModal/PassphraseMismatchModal';

type PassphraseModalProps = { device: TrezorDevice };

export const PassphraseModal = ({ device }: PassphraseModalProps) => {
    const discovery = useSelector(state => selectDiscoveryByDevicePath(state, device?.path));
    // REQUEST_PASSPHRASE of the scoped flow never reaches the modal state; answer the stored one.
    const requestId = discovery?.passphraseRequestId;
    const { dispatch } = useServices(injectDispatch);
    const isDeviceInteractionModalActive = useSelector(selectIsDeviceInteractionModalActive);
    const onPassphraseConfirm = useCallback(
        (value: string, passphraseOnDevice?: boolean) => {
            if (!discovery) return;

            dispatch(
                submitPassphraseThunk({
                    device,
                    passphrase: value,
                    passphraseOnDevice,
                    requestId,
                }),
            );
        },
        [discovery, dispatch, device, requestId],
    );

    const confirmEmptyPassphrase = useSelector(state =>
        selectIsDiscoveryStatusConfirmEmptyPassphrase(state, device?.path),
    );

    const onBackToInitial = () => {
        dispatch(cancelDiscoveryThunk(device));
        dispatch({ type: UI_EVENTS.CLOSE_UI_WINDOW });
        dispatch(gotoThunk({ routeName: 'suite-switch-device', params: { cancelable: true } }));
    };

    const onCancel = () => {
        dispatch(cancelDiscoveryThunk(device));
        dispatch({ type: UI_EVENTS.CLOSE_UI_WINDOW });
    };

    const onSubmit = useCallback(
        (value: string, passphraseOnDevice?: boolean) => {
            if (!device || !discovery) return;

            if (confirmEmptyPassphrase) {
                onPassphraseConfirm(value, passphraseOnDevice);

                return;
            }

            dispatch(
                submitPassphraseThunk({
                    device,
                    passphrase: value,
                    passphraseOnDevice,
                    requestId,
                }),
            );
        },
        [device, confirmEmptyPassphrase, dispatch, discovery, onPassphraseConfirm, requestId],
    );

    // TODO(device-key): Use the `device` prop, which discovery, submit and cancel already use; the
    // add-wallet flow can run on a device other than the selected one.
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const offerPassphraseOnDevice = useSelector(state =>
        selectHasDevicePassphraseEntryCapability(state, selectedDeviceKey),
    );

    if (!device || !discovery?.isAddingHiddenWallet) return null;

    if (isDeviceInteractionModalActive) return null;

    switch (discovery.status) {
        case 'progress':
            return <DiscoveryLoader />;

        case 'passphrase-duplicate':
            return <PassphraseDuplicateModal device={device} discovery={discovery} />;

        case 'passphrase-mismatch':
            return <PassphraseMismatchModal device={device} discovery={discovery} />;
    }

    if (discovery.isAddingExistingWallet) {
        return (
            <PassphraseWalletExistsFlow
                device={device}
                offerPassphraseOnDevice={offerPassphraseOnDevice}
                discovery={discovery}
                onBackToInitial={onBackToInitial}
                onCancel={onCancel}
                onSubmit={onSubmit}
            />
        );
    }

    return (
        <PassphraseWalletIsNotExistFlow
            device={device}
            offerPassphraseOnDevice={offerPassphraseOnDevice}
            discovery={discovery}
            onBackToInitial={onBackToInitial}
            onCancel={onCancel}
            onSubmit={onSubmit}
        />
    );
};
