import { useEffect } from 'react';

import { selectIsConnectionModalOpen } from '@suite/device';
import {
    MODAL_CONTEXT_DEVICE,
    MODAL_CONTEXT_DEVICE_CONFIRMATION,
    MODAL_CONTEXT_NONE,
    MODAL_CONTEXT_USER,
    closeModal as cancelModal,
    openModal,
    preserveModal,
    removePreserveModal,
    selectDeviceContextWindowType,
    selectModalContext,
    selectModalType,
} from '@suite/modal';
import { gotoThunk, selectRouteName } from '@suite/router';
import {
    connectPopupActions,
    connectPopupCallInnerThunk,
    selectConnectPopupCall,
} from '@suite-common/connect-popup';
import { selectDeviceButtonRequestsByPath } from '@suite-common/device';
import {
    isDiscoveryInProgress,
    selectDiscoveryForSelectedDevice,
    selectIsAddingPassphraseWallet,
} from '@suite-common/wallet-core';
import TrezorConnect, { UI_EVENTS, UI_REQUESTS } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { isArrayMember } from '@trezor/utils';

import { useSelector } from '#src/hooks/suite/useSelector';

const PIN_AND_PASSPHRASE_WINDOW_TYPES = [
    UI_REQUESTS.REQUEST_PIN,
    UI_EVENTS.PIN_INVALID,
    UI_REQUESTS.REQUEST_PASSPHRASE,
    UI_EVENTS.PASSPHRASE_ON_DEVICE,
] as const;

export const useConnectPopupModals = () => {
    const { dispatch } = useServices(injectDispatch);
    const popupCall = useSelector(selectConnectPopupCall);
    const discovery = useSelector(selectDiscoveryForSelectedDevice);
    const isInDiscoveryFlow = isDiscoveryInProgress(discovery);
    const isAddingPassphraseWallet = useSelector(selectIsAddingPassphraseWallet);

    // Modal opening control
    const modalContext = useSelector(selectModalContext);
    const modalType = useSelector(selectModalType);
    const deviceWindowType = useSelector(selectDeviceContextWindowType);
    const activeRoute = useSelector(selectRouteName);
    const isConnectionModalOpen = useSelector(selectIsConnectionModalOpen);
    // The device the call runs on, which may not be the selected one.
    const lastButtonRequestCode = useSelector(
        state => selectDeviceButtonRequestsByPath(state, popupCall?.devicePath).at(-1)?.code,
    );
    const isVerifyPromptOpen =
        popupCall?.state === 'address-confirmation' &&
        popupCall.addresses.some(({ loading }) => loading) &&
        // The device shows the address only after the prompt has been answered, but
        // buttonRequestMiddleware drops that request here, so it never replaces the prompt. Button
        // requests are cleared after every call, so the request belongs to this Verify call.
        lastButtonRequestCode !== 'ButtonRequest_Address' &&
        (modalContext === MODAL_CONTEXT_DEVICE_CONFIRMATION ||
            (deviceWindowType !== undefined &&
                isArrayMember(deviceWindowType, PIN_AND_PASSPHRASE_WINDOW_TYPES)));
    // The picker loads and verifies accounts on the device. A discovery, e.g. of a device connected
    // again, asks for its PIN or passphrase as well.
    const isPickerPromptInUse =
        popupCall?.state === 'select-account' &&
        (popupCall.loadingKey !== undefined ||
            popupCall.candidates.some(({ verifying }) => verifying) ||
            isInDiscoveryFlow);
    useEffect(() => {
        const isConnectModal =
            modalContext === MODAL_CONTEXT_USER &&
            modalType &&
            [
                'connect-popup',
                'connect-loading',
                'connect-address-confirmation',
                'connect-select-account',
                'connect-error',
                'connect-popup-tx-simulation',
            ].includes(modalType);

        // During a connect popup call the device may request interaction
        // (e.g. BUTTON_REQUEST / REQUEST_PIN).  This replaces the current
        // MODAL_CONTEXT_USER modal with a MODAL_CONTEXT_DEVICE modal that
        // inherits preserve=true.  After the device interaction finishes,
        // CLOSE_UI_WINDOW is blocked by preserve, leaving the device modal
        // on screen.  We must allow connect modals to replace these stale
        // device modals, otherwise the error/loading modal never opens.
        const isReplaceableByConnectModal =
            isConnectModal ||
            modalContext === MODAL_CONTEXT_DEVICE ||
            modalContext === MODAL_CONTEXT_DEVICE_CONFIRMATION;

        const openIfNeeded = (
            type:
                | 'connect-popup'
                | 'connect-loading'
                | 'connect-address-confirmation'
                | 'connect-select-account'
                | 'connect-error'
                | 'connect-popup-tx-simulation',
        ) => {
            // Prevent duplicate opening of the same modal
            // And also prevent opening connect modals if different modal is already open
            if (
                modalType !== type &&
                (modalContext === MODAL_CONTEXT_NONE || isReplaceableByConnectModal)
            ) {
                dispatch(openModal({ type }));
                // Prevent UI_EVENTS.CLOSE_UI_WINDOW from unrelated TrezorConnect
                // calls (e.g. discovery finishing in the background) from closing
                // the connect popup modal.
                dispatch(preserveModal());
            }
        };

        switch (popupCall?.state) {
            case 'permission-request': {
                return openIfNeeded('connect-popup');
            }
            case 'ongoing': {
                // During device interaction it opens a
                // MODAL_CONTEXT_DEVICE modal (e.g. "confirm on device").
                // Don't replace it with the generic loading spinner.
                if (
                    modalContext === MODAL_CONTEXT_DEVICE ||
                    modalContext === MODAL_CONTEXT_DEVICE_CONFIRMATION
                ) {
                    return;
                }

                return openIfNeeded('connect-loading');
            }
            case 'address-confirmation': {
                // A running Verify call waits for the PIN, passphrase or confirmation entered in
                // this prompt, or the user needs its instruction for entering them on the device.
                // A prompt left over from the finished export is still replaced.
                if (isVerifyPromptOpen) {
                    return;
                }

                return openIfNeeded('connect-address-confirmation');
            }
            case 'select-account': {
                // The picker itself triggers nested device calls (derive/verify) that
                // open MODAL_CONTEXT_DEVICE modals; don't replace those with the picker.
                // A prompt left over from a call that has ended is replaced: it inherits
                // preserve from the picker, so CLOSE_UI_WINDOW does not close it.
                if (
                    (modalContext === MODAL_CONTEXT_DEVICE && isPickerPromptInUse) ||
                    modalContext === MODAL_CONTEXT_DEVICE_CONFIRMATION
                ) {
                    return;
                }

                return openIfNeeded('connect-select-account');
            }
            case 'tx-simulation': {
                return openIfNeeded('connect-popup-tx-simulation');
            }
            case 'error':
            case 'call-error': {
                // A wallet added in the device list of the error modal is authorized by a
                // discovery, which asks for its PIN or passphrase. Continue waits for it.
                if (
                    isInDiscoveryFlow &&
                    (modalContext === MODAL_CONTEXT_DEVICE ||
                        modalContext === MODAL_CONTEXT_DEVICE_CONFIRMATION)
                ) {
                    // The prompt inherits preserve from the error modal, which would keep it on
                    // screen after the discovery's call has ended.
                    dispatch(removePreserveModal());

                    return;
                }

                // The passphrase steps of a passphrase wallet are not a Redux modal. An error
                // modal opened after them covers them, for example after a T1 PIN prompt.
                if (isAddingPassphraseWallet && modalContext === MODAL_CONTEXT_NONE) {
                    return;
                }

                return openIfNeeded('connect-error');
            }
            case 'deeplink-callback': {
                // Not used on desktop
                return;
            }
            case 'switch-device': {
                if (modalContext !== MODAL_CONTEXT_NONE && !isInDiscoveryFlow) {
                    TrezorConnect.cancel({ reason: 'switching-device' });
                    dispatch(removePreserveModal());
                    dispatch(cancelModal());
                    dispatch(
                        gotoThunk({
                            routeName: 'suite-switch-device',
                            params: {
                                cancelable: true,
                            },
                        }),
                    );
                }

                return;
            }
            case 'finished': {
                // A connect popup call has completed — close the connect
                // modal or any stale device modal left over from a device
                // interaction during the call (preserve blocked its close).
                if (isReplaceableByConnectModal) {
                    dispatch(removePreserveModal());
                    dispatch(cancelModal());
                }
                // Clear state after allowing everything to update
                setTimeout(() => {
                    dispatch(connectPopupActions.clearCall());
                }, 100);

                return;
            }
            default: {
                // No active popup call — only clean up orphaned connect
                // modals.  Do NOT close device modals here, they are
                // unrelated to the connect popup flow.
                if (isConnectModal) {
                    dispatch(removePreserveModal());
                    dispatch(cancelModal());
                }

                return;
            }
        }
    }, [
        popupCall?.state,
        modalType,
        modalContext,
        activeRoute,
        dispatch,
        isInDiscoveryFlow,
        isAddingPassphraseWallet,
        isVerifyPromptOpen,
        isPickerPromptInUse,
    ]);

    // Restart thunk once device is selected
    useEffect(() => {
        if (
            popupCall?.state === 'switch-device' &&
            activeRoute !== 'suite-switch-device' &&
            // This check prevents restarting the call immediately after it was created, since the route may not be updated yet
            popupCall?.timestamp < Date.now() - 500 &&
            // Wait for discovery user flow to finish
            !isInDiscoveryFlow &&
            !isConnectionModalOpen
        ) {
            dispatch(
                connectPopupCallInnerThunk({
                    ...popupCall,
                }),
            );
        }
    }, [popupCall, activeRoute, dispatch, isInDiscoveryFlow, isConnectionModalOpen]);
};
