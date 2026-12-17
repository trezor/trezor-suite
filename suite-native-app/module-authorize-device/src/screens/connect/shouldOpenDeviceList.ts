export type DeviceListState = {
    // Whether the pairing screen opened the device list and has not been focused since.
    isOpen: boolean;
    // Pairable devices the user has already seen in the device list.
    seenDeviceIds: ReadonlySet<string>;
};

export type DeviceListOpening = {
    isFocused: boolean;
    pairableDeviceIds: readonly string[];
    state: DeviceListState;
};

export const initialDeviceListState: DeviceListState = { isOpen: false, seenDeviceIds: new Set() };

const addDeviceIds = (deviceIds: ReadonlySet<string>, newDeviceIds: readonly string[]) =>
    newDeviceIds.every(id => deviceIds.has(id))
        ? deviceIds
        : new Set([...deviceIds, ...newDeviceIds]);

/**
 * Decides whether the pairing screen opens the device list. The list opens when a pairable device
 * appears that the user has not seen in it yet, so going back from it, e.g. with the Android back
 * button, does not open it again for the same devices, while a newly advertising device does.
 * Devices count as seen once the list opens and while it stays open; they are forgotten once no
 * pairable device is left. The list opens only while the pairing screen is focused, since
 * navigating from a screen below another one, e.g. the THP confirmation, would close the screen
 * on top.
 */
export const shouldOpenDeviceList = ({
    isFocused,
    pairableDeviceIds,
    state,
}: DeviceListOpening): { shouldOpen: boolean; state: DeviceListState } => {
    const isOpen = state.isOpen && !isFocused;

    if (pairableDeviceIds.length === 0) {
        return { shouldOpen: false, state: { isOpen, seenDeviceIds: new Set() } };
    }

    if (!isFocused) {
        const seenDeviceIds = isOpen
            ? addDeviceIds(state.seenDeviceIds, pairableDeviceIds)
            : state.seenDeviceIds;

        return { shouldOpen: false, state: { isOpen, seenDeviceIds } };
    }

    const hasUnseenDevice = pairableDeviceIds.some(id => !state.seenDeviceIds.has(id));
    if (!hasUnseenDevice)
        return { shouldOpen: false, state: { isOpen, seenDeviceIds: state.seenDeviceIds } };

    return {
        shouldOpen: true,
        state: {
            isOpen: true,
            seenDeviceIds: addDeviceIds(state.seenDeviceIds, pairableDeviceIds),
        },
    };
};
