import { type UnknownAction } from '@reduxjs/toolkit';
import { type MiddlewareAPI, type Dispatch as ReduxDispatch } from 'redux';

import {
    type GotoThunkState,
    closeModalAppThunk,
    gotoThunk,
    selectIsRouterLocked,
    selectRouteName,
    selectRouterApp,
    selectRouterParams,
} from '@suite/router';
import {
    type DeviceRootState,
    deviceActions,
    selectDeviceByKey,
    selectDevicesCount,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { type TrezorDevice } from '@suite-common/suite-types';
import { type Dispatch } from '@trezor/redux-utils';

type RedirectMiddlewareState = GotoThunkState & DeviceRootState;

const handleDeviceRedirect = (
    dispatch: Dispatch,
    state: RedirectMiddlewareState,
    device?: TrezorDevice,
) => {
    // no device, no redirect
    if (!device?.features) {
        return;
    }

    const devicesCount = selectDevicesCount(state);

    // more then one device is connected, user might be working with previously connected device.
    // redirect is not desirable here
    if (devicesCount > 1) {
        return;
    }

    // device firmware update required, redirect to "firmware update"
    if (device.firmware === 'required') {
        dispatch(gotoThunk({ routeName: 'firmware-index' }));
    }

    const selected = selectDeviceByKey(state, selectSelectedDeviceKey(state));

    // reset wallet params if switching from one device to another
    if (
        selected &&
        selected.id !== device.id &&
        selectRouterApp(state) === 'wallet' &&
        selectRouterParams(state)
    ) {
        const routeName = selectRouteName(state);
        if (routeName) {
            dispatch(gotoThunk({ routeName }));
        }
    }
};
/**
 * Middleware containing all redirection logic
 */
const redirect =
    (api: MiddlewareAPI<Dispatch, RedirectMiddlewareState>) =>
    (next: ReduxDispatch<UnknownAction>) =>
    (action: UnknownAction): UnknownAction => {
        const isRouterLocked = selectIsRouterLocked(api.getState());

        if (isRouterLocked) {
            next(action);
            // router is locked, no redirect except for switch-device modal app
            if (
                deviceActions.selectDevice.match(action) &&
                !action.payload &&
                selectRouterApp(api.getState()) === 'switch-device'
            ) {
                api.dispatch(closeModalAppThunk());
            }

            return action;
        }

        if (deviceActions.selectDevice.match(action)) {
            handleDeviceRedirect(api.dispatch, api.getState(), action.payload);
        }

        next(action);

        return action;
    };

export default redirect;
