import { type DevicePresenceSignals } from './presenceTypes';

/** @serviceContract */
export type ReadDevicePresenceSignals = (
    previous: DevicePresenceSignals | null,
) => Promise<DevicePresenceSignals>;

export type ReadDevicePresenceSignalsDep = { readDevicePresenceSignals: ReadDevicePresenceSignals };
