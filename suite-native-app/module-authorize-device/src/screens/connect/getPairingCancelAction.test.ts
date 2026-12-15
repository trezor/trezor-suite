import { AuthorizeDeviceStackRoutes } from '@suite-native/navigation';

import { getPairingCancelAction } from './getPairingCancelAction';

const pairingKey = 'pairing-key';

const createState = (...names: AuthorizeDeviceStackRoutes[]) => ({
    index: names.length - 1,
    routes: names.map((name, index) => ({
        name,
        key: name === AuthorizeDeviceStackRoutes.TurnOnAndUnlockDevice ? pairingKey : `${index}`,
    })),
});

describe(getPairingCancelAction.name, () => {
    const {
        TurnOnAndUnlockDevice,
        ConnectBluetoothDevice,
        ConnectDeviceCrossroads,
        ThpConfirmation,
    } = AuthorizeDeviceStackRoutes;

    it.each([
        ['entered directly from Home', [TurnOnAndUnlockDevice], { type: 'closeStack' }],
        [
            'entered directly from Home with the device list open',
            [TurnOnAndUnlockDevice, ConnectBluetoothDevice],
            { type: 'closeStack' },
        ],
        [
            'entered from the crossroads',
            [ConnectDeviceCrossroads, TurnOnAndUnlockDevice],
            { type: 'pop', count: 1 },
        ],
        [
            'entered from the crossroads with the device list open',
            [ConnectDeviceCrossroads, TurnOnAndUnlockDevice, ConnectBluetoothDevice],
            { type: 'pop', count: 2 },
        ],
        [
            'progressed into THP confirmation',
            [
                ConnectDeviceCrossroads,
                TurnOnAndUnlockDevice,
                ConnectBluetoothDevice,
                ThpConfirmation,
            ],
            { type: 'none' },
        ],
        [
            'progressed into THP confirmation from Home',
            [TurnOnAndUnlockDevice, ThpConfirmation],
            { type: 'none' },
        ],
        ['no longer in the stack', [ConnectDeviceCrossroads], { type: 'none' }],
    ] as const)('when %s', (_, names, expected) => {
        expect(getPairingCancelAction(createState(...names), pairingKey)).toEqual(expected);
    });

    it('does nothing while a screen below the pairing screen is focused', () => {
        const state = createState(
            ConnectDeviceCrossroads,
            TurnOnAndUnlockDevice,
            ConnectBluetoothDevice,
        );
        expect(getPairingCancelAction({ ...state, index: 0 }, pairingKey)).toEqual({
            type: 'none',
        });
    });
});
