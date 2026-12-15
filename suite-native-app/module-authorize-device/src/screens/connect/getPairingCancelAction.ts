import { type NavigationState } from '@react-navigation/native';

import { AuthorizeDeviceStackRoutes } from '@suite-native/navigation';

export type PairingCancelAction =
    { type: 'none' } | { type: 'closeStack' } | { type: 'pop'; count: number };

/**
 * Decides how canceling a Bluetooth alert closes the pairing screen identified by its route key.
 * Only the pairing screen or the device list above it can be canceled, never a later step such
 * as THP confirmation, which the pairing screen stays mounted below.
 */
export const getPairingCancelAction = (
    state: Pick<NavigationState, 'index' | 'routes'>,
    pairingRouteKey: string,
): PairingCancelAction => {
    const pairingRouteIndex = state.routes.findIndex(route => route.key === pairingRouteKey);
    const isPairingFocused =
        pairingRouteIndex !== -1 &&
        pairingRouteIndex <= state.index &&
        state.routes
            .slice(pairingRouteIndex + 1, state.index + 1)
            .every(route => route.name === AuthorizeDeviceStackRoutes.ConnectBluetoothDevice);
    if (!isPairingFocused) return { type: 'none' };

    // Pairing opened directly from Home, so canceling closes the whole stack.
    if (pairingRouteIndex === 0) return { type: 'closeStack' };

    return { type: 'pop', count: state.index - pairingRouteIndex + 1 };
};
