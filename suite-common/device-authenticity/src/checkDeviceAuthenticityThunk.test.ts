import { messageSystemInitialState } from '@suite-common/message-system';
import { persistentDeviceDataActions } from '@suite-common/persistent-device-data';
import type {
    PersistentDeviceData,
    StoredAuthenticateDeviceResult,
    TrezorDevice,
} from '@suite-common/suite-types';
import { defaultDevicePersistentData, mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot, testMocks } from '@suite-common/test-utils';
import { type ToastPayload, notificationsActions } from '@suite-common/toast-notifications';
import TrezorConnect, { type AuthenticateDeviceResult, type Response } from '@trezor/connect';
import { DeviceModelInternal } from '@trezor/device-utils';
import type { Err, Ok } from '@trezor/type-utils';

import {
    type CheckDeviceAuthenticityThunkState,
    checkDeviceAuthenticityThunk,
} from './checkDeviceAuthenticityThunk';

const persistedDeviceModel = DeviceModelInternal.T3T1;

const getPersistentDeviceData = (device: TrezorDevice): PersistentDeviceData => ({
    ...defaultDevicePersistentData,
    device_id: device.features?.device_id ?? null,
    internal_model: persistedDeviceModel,
});

const initStore = (device?: TrezorDevice, isDeviceDataPersisted = true) =>
    createTestCompositionRoot<void, CheckDeviceAuthenticityThunkState>({
        preloadedState: {
            device: {
                selectedDevice: device,
                devices: device ? [device] : [],
            },
            messageSystem: messageSystemInitialState,
            persistentDeviceData: {
                devices: device && isDeviceDataPersisted ? [getPersistentDeviceData(device)] : [],
            },
        },
    }).services.store;

const getDevice = (isLocked: boolean) => ({
    ...mockSuiteDevice(undefined, { bootloader_locked: isLocked }),
});

const connectCallFailResponse: Err<any> = {
    success: false,
    error: { message: 'error' },
};

const verificationSuccessResponse: Ok<AuthenticateDeviceResult> = {
    success: true,
    payload: {
        optigaResult: {
            valid: true,
            caPubKey: 'not-blacklisted-ca-pub-key',
            rootPubKey: 'recognized-root-pub-key',
        },
        tropicResult: null,
        mcuResult: null,
    },
};

const verifyFailureResponseNotFound: Ok<AuthenticateDeviceResult> = {
    success: true,
    payload: {
        optigaResult: {
            valid: false,
            error: 'ROOT_PUBKEY_NOT_FOUND',
            caPubKey: 'bad-ca-pub-key',
        },
        tropicResult: null,
        mcuResult: null,
    },
};

const verifyFailureResponseBlacklisted: Ok<AuthenticateDeviceResult> = {
    success: true,
    payload: {
        optigaResult: {
            valid: false,
            error: 'CA_PUBKEY_BLACKLISTED',
            caPubKey: 'blacklisted-root-pub-key',
        },
        tropicResult: null,
        mcuResult: null,
    },
};

const verifyFailureResponseOverallError: Ok<AuthenticateDeviceResult> = {
    success: true,
    payload: {
        ...verificationSuccessResponse.payload,
        overallError: 'SERIAL_NUMBER_MISMATCH',
        overallErrorDetails: 'Serial number differs from optiga: tropic',
    },
};

const deviceWithLockedBootloader = getDevice(true);

type Fixture = {
    description: string;
    device: TrezorDevice | undefined;
    isDeviceDataPersisted?: boolean;
    mockedConnectResponse?: Awaited<Response<AuthenticateDeviceResult>>;
    expectedFulfilled: boolean;
    expectedToastType?: ToastPayload['type'];
    expectedToastError?: string;
    expectedResult?: StoredAuthenticateDeviceResult;
};

const fixtures: Fixture[] = [
    {
        description: 'Success',
        device: deviceWithLockedBootloader,
        mockedConnectResponse: verificationSuccessResponse,
        expectedFulfilled: true,
        expectedToastType: 'device-authenticity-success',
        expectedResult: { valid: true, ...verificationSuccessResponse.payload },
    },
    {
        description: 'Success - skip toast',
        device: deviceWithLockedBootloader,
        mockedConnectResponse: verificationSuccessResponse,
        expectedFulfilled: true,
        expectedResult: { valid: true, ...verificationSuccessResponse.payload },
    },
    {
        description: 'Exception - missing device',
        device: undefined,
        expectedFulfilled: false,
    },
    {
        description: 'No result - aborted on device or some other error',
        device: deviceWithLockedBootloader,
        mockedConnectResponse: connectCallFailResponse,
        expectedFulfilled: false,
        expectedToastType: 'error',
        expectedResult: undefined,
    },
    {
        description: 'Error - root pub key not found',
        device: deviceWithLockedBootloader,
        mockedConnectResponse: verifyFailureResponseNotFound,
        expectedFulfilled: false,
        expectedToastType: 'device-authenticity-error',
        expectedResult: { valid: false, ...verifyFailureResponseNotFound.payload },
    },
    {
        description: 'Error - caPubKey is blacklisted',
        device: deviceWithLockedBootloader,
        mockedConnectResponse: verifyFailureResponseBlacklisted,
        expectedFulfilled: false,
        expectedToastType: 'device-authenticity-error',
        expectedResult: { valid: false, ...verifyFailureResponseBlacklisted.payload },
    },
    {
        description: 'Error - overall error while all proofs are valid',
        device: deviceWithLockedBootloader,
        mockedConnectResponse: verifyFailureResponseOverallError,
        expectedFulfilled: false,
        expectedToastType: 'device-authenticity-error',
        expectedToastError: 'Device is not authentic: SERIAL_NUMBER_MISMATCH',
        expectedResult: { valid: false, ...verifyFailureResponseOverallError.payload },
    },
    {
        description: 'Error - missing persisted device data',
        device: deviceWithLockedBootloader,
        isDeviceDataPersisted: false,
        expectedFulfilled: false,
        expectedToastType: 'error',
    },
    {
        description: 'Error - bootloader unlocked',
        device: getDevice(false),
        mockedConnectResponse: connectCallFailResponse,
        expectedFulfilled: false,
        expectedToastType: 'error',
        expectedResult: { valid: false, error: 'error' },
    },
];

describe('Check device authenticity', () => {
    fixtures.forEach(f => {
        it(f.description, async () => {
            const isDeviceDataPersisted = f.isDeviceDataPersisted ?? true;
            const store = initStore(f.device, isDeviceDataPersisted);
            testMocks.setTrezorConnectFixtures(f.mockedConnectResponse);
            await store.dispatch(
                checkDeviceAuthenticityThunk({
                    allowDebugKeys: false,
                    skipSuccessToast: !f.expectedToastType,
                }),
            );

            const actions = store.getActions();
            // always expecting to have started
            const expectedActions = [checkDeviceAuthenticityThunk.pending.type];
            // expected to have emitted toast
            if (f.expectedToastType) {
                expectedActions.splice(1, 0, notificationsActions.addToast.type);
                const toastAction = actions.find(notificationsActions.addToast.match);
                expect(notificationsActions.addToast.match(toastAction)).toBe(true);
                if (notificationsActions.addToast.match(toastAction)) {
                    expect(toastAction.payload.type).toBe(f.expectedToastType);
                    if (f.expectedToastError) {
                        expect(toastAction.payload).toHaveProperty('error', f.expectedToastError);
                    }
                }
            }
            // thunk is expected to fail fast if there is no device, and not emit a result, which is always bound to device
            if (f.device && isDeviceDataPersisted) {
                expectedActions.push(persistentDeviceDataActions.setDeviceAuthenticityResult.type);
            }
            if (f.expectedFulfilled) {
                expectedActions.push(checkDeviceAuthenticityThunk.fulfilled.type);
                const resultAction = actions[actions.length - 2];
                expect(
                    persistentDeviceDataActions.setDeviceAuthenticityResult.match(resultAction),
                ).toBe(true);
                if (persistentDeviceDataActions.setDeviceAuthenticityResult.match(resultAction)) {
                    expect(resultAction.payload.result).toEqual(f.expectedResult);
                }
            } else {
                expectedActions.push(checkDeviceAuthenticityThunk.rejected.type);
            }
            expect(actions.map(action => action.type)).toEqual(expectedActions);
        });
    });

    it('passes the model persisted for the device to Connect', async () => {
        const authenticateDeviceSpy = jest.spyOn(TrezorConnect, 'authenticateDevice');
        const store = initStore(deviceWithLockedBootloader);
        testMocks.setTrezorConnectFixtures(verificationSuccessResponse);

        await store.dispatch(checkDeviceAuthenticityThunk({ allowDebugKeys: false }));

        expect(authenticateDeviceSpy).toHaveBeenCalledWith(
            expect.objectContaining({ expectedDeviceModel: persistedDeviceModel }),
        );
        authenticateDeviceSpy.mockRestore();
    });

    it('does not call Connect without persisted device data', async () => {
        const authenticateDeviceSpy = jest.spyOn(TrezorConnect, 'authenticateDevice');
        const store = initStore(deviceWithLockedBootloader, false);

        await store.dispatch(checkDeviceAuthenticityThunk({ allowDebugKeys: false }));

        expect(authenticateDeviceSpy).not.toHaveBeenCalled();
        authenticateDeviceSpy.mockRestore();
    });
});
