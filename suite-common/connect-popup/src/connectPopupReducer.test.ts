import { deviceInitialState } from '@suite-common/device';
import { asDeviceKey } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { TypedError, serializeError } from '@trezor/connect-common/src/constants/errors';
import { mockActionType } from '@trezor/redux-utils/mocks';

import { connectPopupActions } from './connectPopupActions';
import {
    connectPopupInitialState,
    prepareConnectPopupReducer,
    selectCanSwitchConnectPopupDevice,
    selectConnectPopupDisplayDevice,
    selectConnectPopupPromptDevice,
    selectIsConnectAppSilentModeByOrigin,
} from './connectPopupReducer';
import {
    type AppRememberedPermission,
    CALL_SOURCE_DEEPLINK,
    CALL_SOURCE_DESKTOP_WS,
    CALL_SOURCE_MCP,
    CALL_SOURCE_WALLETCONNECT,
    UNKNOWN_PROCESS,
} from './connectPopupTypes';

const connectPopupReducer = prepareConnectPopupReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
});

const rememberApps = (...apps: AppRememberedPermission[]) =>
    apps.reduce(
        (state, payload) =>
            connectPopupReducer(state, connectPopupActions.rememberAppPermissions(payload)),
        connectPopupInitialState,
    );

const appProcess = { name: 'App', fullPath: '/usr/bin/app', warning: false };
const app: AppRememberedPermission = {
    type: CALL_SOURCE_DESKTOP_WS,
    origin: 'https://example.com',
    process: appProcess,
    manifest: { appName: 'App' },
    allowedPermissions: [{ permission: 'read_address' }],
};

const deeplinkApp: AppRememberedPermission = {
    type: CALL_SOURCE_DEEPLINK,
    origin: 'myapp://',
    manifest: { appName: 'App' },
    allowedPermissions: [{ permission: 'read_address' }],
};

describe('rememberAppPermissions', () => {
    it.each<[string, AppRememberedPermission]>([
        [
            'another process',
            {
                ...app,
                process: { ...appProcess, fullPath: '/usr/bin/other' },
                allowedPermissions: [{ permission: 'sign' }],
            },
        ],
        [
            'another source type',
            { ...app, type: CALL_SOURCE_MCP, allowedPermissions: [{ permission: 'sign' }] },
        ],
    ])(
        'replaces, never extends, the permissions remembered for %s of the same origin',
        (_, otherApp) => {
            expect(rememberApps(app, otherApp).permissions).toEqual([otherApp]);
        },
    );

    it('does not remember permissions for an app with the origin null', () => {
        expect(rememberApps({ ...app, origin: 'null' }).permissions).toEqual([]);
    });

    it('remembers a deeplink whose callback URL has no host', () => {
        expect(rememberApps(deeplinkApp).permissions).toEqual([deeplinkApp]);
    });

    it.each(['*', '', 'https://*.example.com', ' https://example.com', 'myapp://', 'file://'])(
        'does not remember permissions for an app whose origin %p is not established',
        origin => {
            expect(rememberApps({ ...app, origin }).permissions).toEqual([]);
        },
    );

    it('does not remember permissions for a desktop app whose process is unknown', () => {
        expect(rememberApps({ ...app, process: UNKNOWN_PROCESS }).permissions).toEqual([]);
    });

    it('does not remember permissions for a walletconnect app', () => {
        expect(
            rememberApps({ ...app, type: CALL_SOURCE_WALLETCONNECT, process: undefined })
                .permissions,
        ).toEqual([]);
    });

    it.each(['', '   '])(
        'does not remember permissions for a desktop app whose process path is %p',
        fullPath => {
            expect(
                rememberApps({ ...app, process: { ...appProcess, fullPath } }).permissions,
            ).toEqual([]);
        },
    );
});

describe('storageLoad', () => {
    // Persisted grants are not validated, so a test may hand over any shape.
    const loadApps = (...apps: unknown[]) =>
        connectPopupReducer(connectPopupInitialState, {
            type: mockActionType('storageLoad'),
            payload: { connect: { permissions: apps } },
        });

    it('loads remembered permissions', () => {
        expect(loadApps(app).permissions).toEqual([app]);
    });

    it('does not load permissions remembered for the origin null by an earlier version', () => {
        expect(loadApps({ ...app, origin: 'null' }).permissions).toEqual([]);
    });

    it('loads a deeplink grant whose callback URL has no host', () => {
        expect(loadApps(deeplinkApp).permissions).toEqual([deeplinkApp]);
    });

    // A grant stored for an unattributed caller would match any later one.
    it.each(['*', '', 'https://*.example.com', ' https://example.com', 'myapp://', 'file://'])(
        'does not load permissions remembered for the unestablished origin %p',
        origin => {
            expect(loadApps({ ...app, origin }).permissions).toEqual([]);
        },
    );

    // Earlier versions could store such a grant with no origin, or under a missing key.
    it.each<[string, unknown]>([
        ['an undefined origin', { ...app, origin: undefined }],
        [
            'no origin at all',
            Object.fromEntries(Object.entries(app).filter(([key]) => key !== 'origin')),
        ],
        ['a null origin', { ...app, origin: null }],
        ['an origin that is not a string', { ...app, origin: 42 }],
    ])('does not load permissions remembered with %s by an earlier version', (_, persisted) => {
        expect(loadApps(persisted).permissions).toEqual([]);
    });

    it('keeps loading the grants it can use next to one it drops', () => {
        const dropped = { ...app, origin: undefined };
        const kept = { ...app, origin: 'https://other.example' };

        expect(loadApps(dropped, app, kept).permissions).toEqual([app, kept]);
    });

    it('does not load permissions remembered for walletconnect by an earlier version', () => {
        expect(
            loadApps({ ...app, type: CALL_SOURCE_WALLETCONNECT, process: undefined }).permissions,
        ).toEqual([]);
    });

    it('does not load permissions remembered for a blank process path by an earlier version', () => {
        expect(loadApps({ ...app, process: { ...appProcess, fullPath: '' } }).permissions).toEqual(
            [],
        );
    });

    // Nothing schema-validates the persisted grants, so a `process` without a path must be
    // dropped like any other malformed entry — a throw here would abort the store hydration.
    it('does not load a permission whose persisted process has no path', () => {
        const withoutPath = { ...app, process: { name: 'App' } } as unknown;

        expect(loadApps(withoutPath as AppRememberedPermission).permissions).toEqual([]);
    });
});

describe('selectIsConnectAppSilentModeByOrigin', () => {
    const selectSilentMode = (origin: string | undefined, ...apps: AppRememberedPermission[]) =>
        selectIsConnectAppSilentModeByOrigin(
            { connectPopup: { ...connectPopupInitialState, permissions: apps } },
            origin,
        );

    it('is silent for the origin of an app remembered in silent mode', () => {
        expect(selectSilentMode(app.origin, { ...app, silentMode: true })).toBe(true);
    });

    it('is not silent for another origin or for an app that is not in silent mode', () => {
        expect(selectSilentMode('https://other.example', { ...app, silentMode: true })).toBe(false);
        expect(selectSilentMode(app.origin, { ...app, silentMode: false })).toBe(false);
    });

    // Such a grant is never remembered; the selector must not rely on that.
    it.each(['*', 'null', 'https://*.example.com'])(
        'is not silent for the unestablished origin %p, even for a grant stored under it',
        origin => {
            expect(selectSilentMode(origin, { ...app, origin, silentMode: true })).toBe(false);
        },
    );

    it('is not silent when the call has no origin', () => {
        expect(selectSilentMode(undefined, { ...app, silentMode: true })).toBe(false);
    });
});

describe('the wallet the popup names', () => {
    const selected = mockSuiteDevice({
        key: asDeviceKey('selected'),
        id: 'device-a',
        path: '1',
        state: { staticSessionId: 'selected@device-a:0' },
    });
    const bound = mockSuiteDevice({
        key: asDeviceKey('bound'),
        id: 'device-b',
        path: '2',
        state: { staticSessionId: 'bound@device-b:0' },
    });

    const initiateCall = (payload: object = {}) =>
        connectPopupActions.initiateCall({
            method: 'signMessage',
            methodInfo: { methodTitle: 'Sign message', permissionTypes: [] },
            payload,
            source: {
                type: CALL_SOURCE_DESKTOP_WS,
                origin: app.origin,
                process: appProcess,
                manifest: app.manifest,
            },
        } as Parameters<typeof connectPopupActions.initiateCall>[0]);
    const bindCall = connectPopupActions.setCallDeviceKey(bound.key);
    const failCall = (code: 'Device_Disconnected' | 'Method_InvalidParameter') =>
        connectPopupActions.setError(serializeError(TypedError(code)));

    type Action = Parameters<typeof connectPopupReducer>[1];
    const createState = (actions: Action[], devices = [selected, bound]) => ({
        connectPopup: actions.reduce(connectPopupReducer, connectPopupInitialState),
        device: { ...deviceInitialState, devices, selectedDevice: selected },
    });

    it.each<[string, Action[]]>([
        ['before the call is bound', [initiateCall()]],
        [
            'while the user switches the wallet',
            [initiateCall(), bindCall, connectPopupActions.switchDevice()],
        ],
        ['after a device error', [initiateCall(), bindCall, failCall('Device_Disconnected')]],
    ])('is the selected one %s', (_, actions) => {
        const state = createState(actions);

        expect(selectCanSwitchConnectPopupDevice(state)).toBe(true);
        expect(selectConnectPopupDisplayDevice(state)).toEqual(selected);
    });

    it.each<[string, Action[]]>([
        ['once the call is bound', [initiateCall(), bindCall]],
        [
            'after an error which is not of the device',
            [initiateCall(), bindCall, failCall('Method_InvalidParameter')],
        ],
        [
            'after a device error, when the caller has named the wallet',
            [initiateCall({ device: bound }), bindCall, failCall('Device_Disconnected')],
        ],
    ])('is the one of the call %s', (_, actions) => {
        const state = createState(actions);

        expect(selectCanSwitchConnectPopupDevice(state)).toBe(false);
        expect(selectConnectPopupDisplayDevice(state)).toEqual(bound);
    });

    it.each<[string, Action[], (typeof selected)[]]>([
        ['the wallet of the call is gone', [initiateCall(), bindCall], [selected]],
        [
            'the wallet the caller has named is not known',
            [initiateCall({ device: { state: { staticSessionId: 'other@device-c:0' } } })],
            [selected, bound],
        ],
    ])('is none, not the selected one, when %s', (_, actions, devices) => {
        expect(selectConnectPopupDisplayDevice(createState(actions, devices))).toBeUndefined();
    });

    it('is the one of the call only for a prompt of its device while the call uses it', () => {
        const ongoing = createState([initiateCall(), bindCall]);

        expect(selectConnectPopupPromptDevice(ongoing)).toEqual(bound);
        expect(selectConnectPopupPromptDevice(ongoing, bound.path)).toEqual(bound);
        expect(selectConnectPopupPromptDevice(ongoing, selected.path)).toEqual(selected);

        const finished = createState([initiateCall(), bindCall, connectPopupActions.finishCall()]);

        expect(selectConnectPopupPromptDevice(finished, bound.path)).toEqual(selected);
    });
});
