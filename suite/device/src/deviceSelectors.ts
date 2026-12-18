import { type DesktopDeviceRootState, type DesktopDeviceState } from './deviceSlice';

export const selectIsConnectionModalOpen = (state: DesktopDeviceRootState) =>
    state.device.isConnectionModalOpen;

export const selectDeviceDefaultConnectionMode = (state: DesktopDeviceRootState) =>
    state.device.defaultConnectionMode;

// Just the lock, so the states checking it need no other desktop device field.
export type DeviceLockRootState = { device: Pick<DesktopDeviceState, 'lockCount'> };

export const selectIsDeviceLocked = (state: DeviceLockRootState) => state.device.lockCount > 0;
