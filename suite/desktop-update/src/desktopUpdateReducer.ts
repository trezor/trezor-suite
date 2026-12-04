import { type PayloadAction, createAction, createSlice } from '@reduxjs/toolkit';

import {
    type HandshakeElectron,
    type UpdateInfo,
    type UpdateProgress,
} from '@suite/desktop-app-api';
import { DesktopAppUpdateState as UpdateState } from '@suite-common/suite-constants';

export { DesktopAppUpdateState as UpdateState } from '@suite-common/suite-constants';

export interface DesktopUpdateState {
    enabled: boolean;
    state: UpdateState;
    // Information about download progress (size, speed, ...)
    progress?: UpdateProgress;
    // Information about latest version (if you're on the latest version, this will contain the current version)
    latest?: UpdateInfo;
    // Displays the global desktop update modal (renders different content as per `state`)
    isModalVisible: boolean;
    allowPrerelease: boolean;
    isAutomaticUpdateEnabled: boolean;
    // Displays an informational modal to view current version
    isVersionInfoModalVisible: boolean;
}

export type DesktopUpdateRootState = {
    desktopUpdate: DesktopUpdateState;
};

/** @deprecated From suite/src/actions/suite/constants/suiteConstants.ts to allow package split */
const DESKTOP_HANDSHAKE = '@suite/desktop-handshake' as const;

const desktopHandshake = createAction<HandshakeElectron>(DESKTOP_HANDSHAKE);

const initialState: DesktopUpdateState = {
    enabled: false,
    state: UpdateState.NotAvailable,
    isModalVisible: false,
    allowPrerelease: false,
    isAutomaticUpdateEnabled: false,
    isVersionInfoModalVisible: false,
};

export const desktopUpdateInitialState = initialState;

const desktopUpdateSlice = createSlice({
    name: 'desktopUpdate',
    initialState,
    reducers: {
        checking: (state: DesktopUpdateState) => {
            state.state = UpdateState.Checking;
        },
        available: (state: DesktopUpdateState, action: PayloadAction<UpdateInfo>) => {
            state.state = UpdateState.Available;
            state.latest = action.payload;
        },
        notAvailable: (
            state: DesktopUpdateState,
            action: PayloadAction<UpdateInfo | undefined>,
        ) => {
            state.state = UpdateState.NotAvailable;
            state.latest = action.payload;
        },
        notSupported: (state: DesktopUpdateState, action: PayloadAction<UpdateInfo>) => {
            state.state = UpdateState.NotSupported;
            state.latest = action.payload;
        },
        download: (state: DesktopUpdateState) => {
            state.state = UpdateState.Downloading;
        },
        downloading: (state: DesktopUpdateState, action: PayloadAction<UpdateProgress>) => {
            state.progress = action.payload;
        },
        ready: (state: DesktopUpdateState, action: PayloadAction<UpdateInfo>) => {
            state.state = UpdateState.Ready;
            state.latest = action.payload;
        },
        setIsUpdateModalVisible: (state: DesktopUpdateState, action: PayloadAction<boolean>) => {
            state.isModalVisible = action.payload;
        },
        setIsVersionInfoModalVisible: (
            state: DesktopUpdateState,
            action: PayloadAction<boolean>,
        ) => {
            state.isVersionInfoModalVisible = action.payload;
        },
        openEarlyAccessEnable: (state: DesktopUpdateState) => {
            state.state = UpdateState.EarlyAccessEnable;
            state.isModalVisible = true;
        },
        openEarlyAccessDisable: (state: DesktopUpdateState) => {
            state.state = UpdateState.EarlyAccessDisable;
            state.isModalVisible = true;
        },
        allowPrerelease: (state: DesktopUpdateState, action: PayloadAction<boolean>) => {
            state.allowPrerelease = action.payload;
        },
        setAutomaticUpdates: (
            state: DesktopUpdateState,
            action: PayloadAction<{ isEnabled: boolean }>,
        ) => {
            state.isAutomaticUpdateEnabled = action.payload.isEnabled;
        },
    },
    extraReducers: builder => {
        builder.addCase(desktopHandshake, (draft, action) => {
            if (action.payload.desktopUpdate) {
                draft.enabled = true;
                draft.allowPrerelease = action.payload.desktopUpdate.allowPrerelease;
                draft.isAutomaticUpdateEnabled =
                    action.payload.desktopUpdate.isAutomaticUpdateEnabled;
            }
        });
    },
});

export const desktopUpdateReducer = desktopUpdateSlice.reducer;
export const desktopUpdateActions = desktopUpdateSlice.actions;

export const openEarlyAccessSetup = (earlyAccessEnabled: boolean) =>
    earlyAccessEnabled
        ? desktopUpdateActions.openEarlyAccessDisable()
        : desktopUpdateActions.openEarlyAccessEnable();

export const selectDesktopUpdate = (state: DesktopUpdateRootState) => state.desktopUpdate;

export const selectDesktopUpdateEnabled = (state: DesktopUpdateRootState) =>
    state.desktopUpdate.enabled;

export const selectDesktopUpdateAllowPrerelease = (state: DesktopUpdateRootState) =>
    state.desktopUpdate.allowPrerelease;

export const selectDesktopUpdateAutomaticUpdateEnabled = (state: DesktopUpdateRootState) =>
    state.desktopUpdate.isAutomaticUpdateEnabled;

export const selectDesktopUpdateProgress = (state: DesktopUpdateRootState) =>
    selectDesktopUpdate(state).progress;

export const selectIsDesktopUpdateModalVisible = (state: DesktopUpdateRootState) =>
    selectDesktopUpdate(state).isModalVisible;

export const selectIsDesktopVersionInfoModalVisible = (state: DesktopUpdateRootState) =>
    selectDesktopUpdate(state).isVersionInfoModalVisible;
