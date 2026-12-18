import { type PayloadAction, isAnyOf } from '@reduxjs/toolkit';

import {
    type DeviceReducerDeps,
    type DeviceReducerState,
    deviceInitialState as commonInitialState,
    deviceActions,
    prepareDeviceReducer as prepareCommonDeviceReducer,
} from '@suite-common/device';
import { createSliceWithExtraDeps } from '@trezor/redux-utils';

export type ConnectionMode = 'cable' | 'bluetooth';

export type DesktopDeviceState = DeviceReducerState & {
    isConnectionModalOpen: boolean;
    defaultConnectionMode: ConnectionMode;
    // Connect calls in progress on any device; device-related UI waits until there are none.
    lockCount: number;
};

export const initialState: DesktopDeviceState = {
    ...commonInitialState,
    isConnectionModalOpen: false,
    defaultConnectionMode: 'cable',
    lockCount: 0,
};

export type DesktopDeviceRootState = {
    device: DesktopDeviceState;
};

// The mode applies only to the current opening, so the next one starts at the type chooser.
const closeConnectionModal = (state: DesktopDeviceState) => {
    state.isConnectionModalOpen = false;
    state.defaultConnectionMode = 'cable';
};

const deviceSlice = createSliceWithExtraDeps({
    name: 'device',
    initialState,
    reducers: {
        toggleConnectionModal: (state: DesktopDeviceState) => {
            if (state.isConnectionModalOpen) {
                closeConnectionModal(state);
            } else {
                state.isConnectionModalOpen = true;
            }
        },
        setConnectionModal: (state: DesktopDeviceState, { payload }: PayloadAction<boolean>) => {
            if (payload) {
                state.isConnectionModalOpen = true;
            } else {
                closeConnectionModal(state);
            }
        },
        setConnectionMode: (
            state: DesktopDeviceState,
            { payload }: PayloadAction<ConnectionMode>,
        ) => {
            state.defaultConnectionMode = payload;
        },
    },
    extraReducers: (builder, extra: DeviceReducerDeps) => {
        const commonReducer = prepareCommonDeviceReducer(extra);

        builder
            .addCase(deviceActions.deviceCallStart, (state, action) => {
                state.lockCount += 1;
                commonReducer(state, action);
            })
            .addCase(deviceActions.deviceCallEnd, (state, action) => {
                state.lockCount = Math.max(state.lockCount - 1, 0);
                commonReducer(state, action);
            })
            .addMatcher(
                isAnyOf(deviceActions.connectDevice, deviceActions.connectUnacquiredDevice),
                (state, action) => {
                    closeConnectionModal(state);
                    commonReducer(state, action);
                },
            )
            .addDefaultCase((state, action) => {
                commonReducer(state, action);
            });
    },
});

export const { toggleConnectionModal, setConnectionModal, setConnectionMode } = deviceSlice.actions;
export const desktopDeviceActions = deviceSlice.actions;
export const prepareDesktopDeviceReducer = deviceSlice.prepareReducer;
