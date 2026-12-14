import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { type DeviceUniquePath, UI_EVENTS, UI_REQUESTS } from '@trezor/connect';

import {
    type DeviceAuthorizationState,
    DeviceAuthorizationStep,
    deviceAuthorizationInitialState,
    deviceAuthorizationReducer,
} from './deviceAuthorizationSlice';
import { flowEndingButtonRequests, pinButtonRequestCodes } from './utils';

const DEVICE_PATH = '1' as DeviceUniquePath;

describe('deviceAuthorizationSlice', () => {
    const getDeviceAuthorizationState = (
        partialState: Partial<DeviceAuthorizationState>,
    ): DeviceAuthorizationState => ({ ...deviceAuthorizationInitialState, ...partialState });

    describe('initial state', () => {
        it('should have correct initial state', () => {
            expect(deviceAuthorizationReducer(undefined, { type: 'unknown' })).toEqual({
                deviceAuthorizationStep: DeviceAuthorizationStep.Idle,
            });
        });
    });

    describe('UI_REQUESTS.REQUEST_PIN', () => {
        it('should set deviceAuthorizationStep to PinRequested', () => {
            const state = deviceAuthorizationReducer(undefined, { type: UI_REQUESTS.REQUEST_PIN });

            expect(state).toEqual({
                deviceAuthorizationStep: DeviceAuthorizationStep.PinRequested,
            });
        });
    });

    describe('UI_REQUESTS.REQUEST_PASSPHRASE', () => {
        it('should set deviceAuthorizationStep to PassphraseRequested when device has staticSessionId', () => {
            const state = deviceAuthorizationReducer(undefined, {
                type: UI_REQUESTS.REQUEST_PASSPHRASE,
                payload: {
                    device: mockSuiteDevice({
                        path: DEVICE_PATH,
                        state: { staticSessionId: 'testWallet@testDevice:0' },
                    }),
                },
            });

            expect(state).toEqual({
                deviceAuthorizationStep: DeviceAuthorizationStep.PassphraseRequested,
                passphraseRequestDevicePath: DEVICE_PATH,
            });
        });

        // Note: This case can happen if you try to create a new passphrase wallet but your device is locked.
        // We will unlock the device for feature (discovery of hidden wallet), but that's the end of device authorization.
        // Passphrase request is than handled by passphrase flow.
        it('should set deviceAuthorizationStep to Idle when device does not have staticSessionId', () => {
            const prevState = getDeviceAuthorizationState({
                deviceAuthorizationStep: DeviceAuthorizationStep.PinRequested,
            });

            const state = deviceAuthorizationReducer(prevState, {
                type: UI_REQUESTS.REQUEST_PASSPHRASE,
            });

            expect(state).toEqual({
                deviceAuthorizationStep: DeviceAuthorizationStep.Idle,
            });
        });

        it('should set deviceAuthorizationStep to Idle when device staticSessionId from connect is undefined', () => {
            const state = deviceAuthorizationReducer(undefined, {
                type: UI_REQUESTS.REQUEST_PASSPHRASE,
                payload: {
                    device: {
                        ...mockSuiteDevice({ path: DEVICE_PATH }),
                        state: { staticSessionId: undefined },
                    },
                },
            });

            expect(state).toEqual({
                deviceAuthorizationStep: DeviceAuthorizationStep.Idle,
                passphraseRequestDevicePath: DEVICE_PATH,
            });
        });
    });

    describe('UI_EVENTS.CLOSE_UI_WINDOW', () => {
        it('should reset deviceAuthorizationStep to Idle from any state', () => {
            const prevState = getDeviceAuthorizationState({
                deviceAuthorizationStep: DeviceAuthorizationStep.PassphraseRequested,
            });

            const state = deviceAuthorizationReducer(prevState, {
                type: UI_EVENTS.CLOSE_UI_WINDOW,
            });

            expect(state).toEqual({
                deviceAuthorizationStep: DeviceAuthorizationStep.Idle,
            });
        });
    });

    describe('isPinButtonRequestCode matcher', () => {
        it.each(pinButtonRequestCodes)(
            'should set deviceAuthorizationStep to PinRequested for %s code',
            code => {
                const state = deviceAuthorizationReducer(undefined, {
                    type: UI_EVENTS.BUTTON_REQUEST,
                    payload: { code },
                });

                expect(state).toEqual({
                    deviceAuthorizationStep: DeviceAuthorizationStep.PinRequested,
                });
            },
        );
    });

    describe('isFlowEndingButtonRequest matcher', () => {
        it.each(flowEndingButtonRequests)(
            'should reset deviceAuthorizationStep to Idle for %j',
            pattern => {
                const prevState = getDeviceAuthorizationState({
                    deviceAuthorizationStep: DeviceAuthorizationStep.PassphraseRequested,
                });

                const state = deviceAuthorizationReducer(prevState, {
                    type: UI_EVENTS.BUTTON_REQUEST,
                    payload: pattern,
                });

                expect(state).toEqual({
                    deviceAuthorizationStep: DeviceAuthorizationStep.Idle,
                });
            },
        );

        it('should not reset deviceAuthorizationStep for ButtonRequest_Other without a matching name', () => {
            const prevState = getDeviceAuthorizationState({
                deviceAuthorizationStep: DeviceAuthorizationStep.PinRequested,
            });

            const state = deviceAuthorizationReducer(prevState, {
                type: UI_EVENTS.BUTTON_REQUEST,
                payload: { code: 'ButtonRequest_Other' },
            });

            expect(state).toEqual({
                deviceAuthorizationStep: DeviceAuthorizationStep.PinRequested,
            });
        });
    });

    it.each([DeviceAuthorizationStep.PinRequested, DeviceAuthorizationStep.PassphraseRequested])(
        'should reset %s to Idle for ButtonRequest_Other confirm_output (Cardano send)',
        deviceAuthorizationStep => {
            const prevState = getDeviceAuthorizationState({ deviceAuthorizationStep });

            const state = deviceAuthorizationReducer(prevState, {
                type: UI_EVENTS.BUTTON_REQUEST,
                payload: { code: 'ButtonRequest_Other', name: 'confirm_output' },
            });

            expect(state).toEqual({
                deviceAuthorizationStep: DeviceAuthorizationStep.Idle,
            });
        },
    );

    describe('isSuiteSyncButtonRequest matcher', () => {
        it.each(['suite_sync', 'secure_sync'])(
            'should set deviceAuthorizationStep to ContinueOnTrezorRequested for %s button request',
            name => {
                const state = deviceAuthorizationReducer(undefined, {
                    type: UI_EVENTS.BUTTON_REQUEST,
                    payload: { name },
                });

                expect(state).toEqual({
                    deviceAuthorizationStep: DeviceAuthorizationStep.ContinueOnTrezorRequested,
                });
            },
        );
    });
});
