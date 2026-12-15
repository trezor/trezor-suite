import {
    type DeviceListOpening,
    initialDeviceListState,
    shouldOpenDeviceList,
} from './shouldOpenDeviceList';

describe(shouldOpenDeviceList.name, () => {
    // Applies the screen states in order, as the effect does, and collects each decision.
    const run = (...screens: Array<Omit<DeviceListOpening, 'state'>>) => {
        let state = initialDeviceListState;

        return screens.map(screen => {
            const result = shouldOpenDeviceList({ ...screen, state });
            ({ state } = result);

            return result.shouldOpen;
        });
    };

    it('opens the list once devices become available on the focused screen', () => {
        expect(
            run(
                { isFocused: true, pairableDeviceIds: [] },
                { isFocused: true, pairableDeviceIds: ['A'] },
            ),
        ).toEqual([false, true]);
    });

    it('does not reopen the list after going back from it while the same devices advertise', () => {
        expect(
            run(
                { isFocused: true, pairableDeviceIds: ['A'] },
                { isFocused: false, pairableDeviceIds: ['A'] },
                { isFocused: true, pairableDeviceIds: ['A'] },
                { isFocused: true, pairableDeviceIds: ['A'] },
            ),
        ).toEqual([true, false, false, false]);
    });

    it('does not reopen the list for devices that appeared while it was open', () => {
        expect(
            run(
                { isFocused: true, pairableDeviceIds: ['A'] },
                { isFocused: false, pairableDeviceIds: ['A', 'B'] },
                { isFocused: true, pairableDeviceIds: ['A', 'B'] },
            ),
        ).toEqual([true, false, false]);
    });

    it('reopens the list when a new device appears after going back from it', () => {
        expect(
            run(
                { isFocused: true, pairableDeviceIds: ['A'] },
                { isFocused: false, pairableDeviceIds: ['A'] },
                { isFocused: true, pairableDeviceIds: ['A'] },
                { isFocused: true, pairableDeviceIds: ['A', 'B'] },
                { isFocused: false, pairableDeviceIds: ['A', 'B'] },
                { isFocused: true, pairableDeviceIds: ['A', 'B'] },
                { isFocused: true, pairableDeviceIds: ['B'] },
            ),
        ).toEqual([true, false, false, true, false, false, false]);
    });

    it('reopens the list when a new device replaces a dismissed one', () => {
        expect(
            run(
                { isFocused: true, pairableDeviceIds: ['A'] },
                { isFocused: false, pairableDeviceIds: ['A'] },
                { isFocused: true, pairableDeviceIds: ['A'] },
                { isFocused: true, pairableDeviceIds: ['B'] },
            ),
        ).toEqual([true, false, false, true]);
    });

    it('opens the list again once devices disappear and come back', () => {
        expect(
            run(
                { isFocused: true, pairableDeviceIds: ['A'] },
                { isFocused: false, pairableDeviceIds: ['A'] },
                { isFocused: true, pairableDeviceIds: ['A'] },
                { isFocused: true, pairableDeviceIds: [] },
                { isFocused: true, pairableDeviceIds: ['A'] },
            ),
        ).toEqual([true, false, false, false, true]);
    });

    it('waits for focus when devices appear under another screen, e.g. THP confirmation', () => {
        expect(
            run(
                { isFocused: false, pairableDeviceIds: ['A'] },
                { isFocused: false, pairableDeviceIds: ['A', 'B'] },
                { isFocused: true, pairableDeviceIds: ['A', 'B'] },
            ),
        ).toEqual([false, false, true]);
    });
});
