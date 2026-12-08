import { deviceActions } from '@suite-common/device';
import { type TrezorDevice } from '@suite-common/suite-types';
import { UI_EVENT, UI_REQUEST, UI_REQUESTS } from '@trezor/connect';
import type {
    PopupEventMessage,
    TrezorConnectPrivilegedAPI,
    UiEventMessage,
    UiRequestMessage,
} from '@trezor/connect-common';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { DISCOVERY_MODULE_PREFIX, discoveryActions } from './discoveryActions';
import { isDiscoveryInProgress, selectDiscoveryByDevicePath } from './discoverySelectors';
import { updateDiscoveryThunk } from './discoveryStateThunks';
import {
    type RunDiscoveryThunkDeps,
    type RunDiscoveryThunkState,
    type StartDiscoveryThunkDeps,
    type StartDiscoveryThunkState,
    runDiscoveryThunk,
    startDiscoveryThunk,
} from './discoveryThunks';
import {
    type DefaultTrezorUIEventHandlerThunkDeps,
    defaultTrezorUIEventHandlerThunk,
} from '../uiEvent/defaultTrezorUIEventHandlerThunk';
import { registerScopedCallId, unregisterScopedCallId } from '../uiEvent/scopedCallIdRegistry';

type RunPassphraseWalletAddingDiscoveryThunkParams = {
    device: TrezorDevice;
};

type RunPassphraseWalletAddingDiscoveryThunkState = RunDiscoveryThunkState;

/** The part of Connect the flow listens on, taken from the services so a test can emit to it. */
export type GetConnectUiEventsDep = {
    getTrezorConnect: () => Pick<TrezorConnectPrivilegedAPI, 'on' | 'off'>;
};

export type RunPassphraseWalletAddingDiscoveryThunkDeps = RunDiscoveryThunkDeps &
    DefaultTrezorUIEventHandlerThunkDeps &
    WithServices<GetConnectUiEventsDep>;

// The "run" step. Exported because for a *new* hidden wallet the run is deferred from
// start — called from PassphraseWalletIsNotExistFlow's "Next" once the user confirms
// best practices (and reused internally for the existing-wallet flow below).
export const runPassphraseWalletAddingDiscoveryThunk = createThunk<
    void,
    RunPassphraseWalletAddingDiscoveryThunkParams,
    {
        state: RunPassphraseWalletAddingDiscoveryThunkState;
        extra: RunPassphraseWalletAddingDiscoveryThunkDeps;
    }
>(
    `${DISCOVERY_MODULE_PREFIX}/runPassphraseWalletAddingDiscovery`,
    async ({ device }, { dispatch, getState, extra }) => {
        const callId = crypto.randomUUID();
        const connect = extra.services.getTrezorConnect();
        const onUiEvent = (message: UiEventMessage | PopupEventMessage | UiRequestMessage) => {
            const { event: _, ...action } = message;
            if (!('callId' in action) || !action.callId) return;
            if (action.callId !== callId) return;

            if (action.type === UI_REQUESTS.REQUEST_PASSPHRASE) {
                const discovery = selectDiscoveryByDevicePath(getState(), device.path);
                if (isDiscoveryInProgress(discovery)) {
                    dispatch(
                        updateDiscoveryThunk({
                            status: { ...discovery, passphraseRequestId: action.requestId },
                            path: device.path,
                        }),
                    );
                }

                // By asking for the passphrase, the device has left whatever it showed before in
                // this call, such as the PIN of a locked device. Connect sends no "close" event for
                // a prompt once it is answered, only one CLOSE_UI_WINDOW at the end of the whole
                // call. A device modal is therefore only ever replaced by the next event, and this
                // one is kept out of it, so nothing else would let PassphraseModal show.
                dispatch(deviceActions.devicePromptAnswered({ callId }));

                return;
            }

            dispatch(defaultTrezorUIEventHandlerThunk(action));
        };

        // Claim this callId so the global handler defers its events to the scoped listener.
        registerScopedCallId(callId);
        connect.on(UI_EVENT, onUiEvent);
        connect.on(UI_REQUEST, onUiEvent);
        try {
            await dispatch(runDiscoveryThunk({ device, callId })).unwrap();
        } finally {
            connect.off(UI_EVENT, onUiEvent);
            connect.off(UI_REQUEST, onUiEvent);
            unregisterScopedCallId(callId);
        }
    },
);

// Internal: for an *existing* hidden wallet, starts and runs immediately (no
// best-practices step to wait for). Only called by startAddWalletDiscoveryThunk.
type StartDiscoveryOfExistingPassphraseWalletThunkPayload = {
    device: TrezorDevice;
    isAddingHiddenWallet?: boolean;
    useScopedCallIds?: boolean;
};

type StartDiscoveryOfExistingPassphraseWalletThunkState = RunDiscoveryThunkState;

type StartDiscoveryOfExistingPassphraseWalletThunkDeps =
    RunPassphraseWalletAddingDiscoveryThunkDeps;

const startDiscoveryOfExistingPassphraseWalletThunk = createThunk<
    void,
    StartDiscoveryOfExistingPassphraseWalletThunkPayload,
    {
        state: StartDiscoveryOfExistingPassphraseWalletThunkState;
        extra: StartDiscoveryOfExistingPassphraseWalletThunkDeps;
    }
>(
    `${DISCOVERY_MODULE_PREFIX}/startDiscoveryOfExistingPassphraseWallet`,
    ({ device, isAddingHiddenWallet, useScopedCallIds }, { dispatch, getState }): void => {
        const currentDiscovery = selectDiscoveryByDevicePath(getState(), device.path);

        if (isDiscoveryInProgress(currentDiscovery)) {
            console.warn(
                'startDiscoveryOfExistingPassphraseWalletThunk: discovery already in progress, cancelling start call',
            );

            return;
        }

        dispatch(
            discoveryActions.startDiscovery(device.path, {
                trigger: 'add-wallet',
                isAddingHiddenWallet,
                isAddingExistingWallet: true,
                useScopedCallIds,
            }),
        );

        if (isAddingHiddenWallet) {
            dispatch(runPassphraseWalletAddingDiscoveryThunk({ device }));
        } else {
            dispatch(runDiscoveryThunk({ device }));
        }
    },
);

// The "start" entry point for the add-wallet buttons. Exported and called from
// AddWalletButton and the retry paths (PassphraseDuplicate / Mismatch / IsNotExist
// modals), which restart the flow. New hidden wallet: only sets state (PassphraseModal
// runs it later); existing hidden / standard wallet: starts the discovery right away.
type StartAddWalletDiscoveryThunkParams = {
    device: TrezorDevice;
    isAddingHiddenWallet?: boolean;
    isAddingExistingWallet?: boolean;
};

type StartAddWalletDiscoveryThunkState = StartDiscoveryOfExistingPassphraseWalletThunkState &
    StartDiscoveryThunkState;

type StartAddWalletDiscoveryThunkDeps = StartDiscoveryOfExistingPassphraseWalletThunkDeps &
    StartDiscoveryThunkDeps;

export const startAddWalletDiscoveryThunk = createThunk<
    void,
    StartAddWalletDiscoveryThunkParams,
    {
        state: StartAddWalletDiscoveryThunkState;
        extra: StartAddWalletDiscoveryThunkDeps;
    }
>(
    `${DISCOVERY_MODULE_PREFIX}/startAddWalletDiscovery`,
    (
        {
            device,
            isAddingHiddenWallet,
            isAddingExistingWallet,
        }: StartAddWalletDiscoveryThunkParams,
        { dispatch },
    ): void => {
        if (isAddingHiddenWallet && isAddingExistingWallet) {
            dispatch(
                startDiscoveryOfExistingPassphraseWalletThunk({
                    device,
                    isAddingHiddenWallet,
                    useScopedCallIds: true,
                }),
            );

            return;
        }

        dispatch(
            startDiscoveryThunk({
                device,
                trigger: 'add-wallet',
                isAddingHiddenWallet,
                isAddingExistingWallet,
                useScopedCallIds: isAddingHiddenWallet,
            }),
        );
    },
);
