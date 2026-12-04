import { setIsAppShellReady } from '@suite-native-app/state';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import {
    type ApplicationInitThunkDeps,
    type ApplicationInitThunkState,
    applicationInitThunk,
} from './applicationInitThunk';
import { postOnboardingInitThunk } from './postOnboardingInitThunk';

const mockPrepareCachedEnvData = jest.fn();
const mockInitMessageSystem = jest.fn();
const mockInitAnalytics = jest.fn();
const mockInitDevices = jest.fn();
const mockCreateImportedDevice = jest.fn();
const mockConfigureBlockchain = jest.fn();
const mockPostOnboardingInit = jest.fn();
const mockInitializationOrder: string[] = [];
const mockSetEarnYieldWorkerBaseUrl = jest.fn();
const mockSetEarnStakingWorkerBaseUrl = jest.fn();
const mockSelectEarnYieldWorkerBaseUrl = jest.fn();
const mockSelectEarnStakingWorkerBaseUrl = jest.fn();
const mockSelectIsOnboardingFinished = jest.fn();

const createDeferredPromise = () => {
    let resolve = () => {};
    const promise = new Promise<void>(promiseResolve => {
        resolve = () => promiseResolve();
    });

    return { promise, resolve };
};

jest.mock('@suite-common/earn-stablecoin-api', () => ({
    defaultEarnYieldWorkerBaseUrl: 'https://default.invalid',
    earnYieldWorkerBaseUrl: { set: (value: string) => mockSetEarnYieldWorkerBaseUrl(value) },
}));

jest.mock('@suite-common/earn-staking-api', () => ({
    defaultEarnStakingWorkerBaseUrl: 'https://default.invalid',
    earnStakingWorkerBaseUrl: { set: (value: string) => mockSetEarnStakingWorkerBaseUrl(value) },
}));

jest.mock('@suite-common/message-system', () => {
    const { createThunk } = jest.requireActual('@trezor/redux-utils');

    return {
        prepareCachedEnvData: () => mockPrepareCachedEnvData(),
        initMessageSystemThunk: createThunk('@test/initMessageSystem', () =>
            mockInitMessageSystem(),
        ),
    };
});

jest.mock('@suite-common/wallet-core', () => {
    const { createThunk } = jest.requireActual('@trezor/redux-utils');

    return {
        configureBlockchainThunk: createThunk('@test/configureBlockchain', () => {
            mockInitializationOrder.push('configureBlockchain');

            return mockConfigureBlockchain();
        }),
        initDevicesThunk: createThunk('@test/initDevices', () => mockInitDevices()),
        createImportedDeviceThunk: createThunk('@test/createImportedDevice', () =>
            mockCreateImportedDevice(),
        ),
    };
});

jest.mock('@suite-native/analytics-redux', () => {
    const { createThunk } = jest.requireActual('@trezor/redux-utils');

    return {
        initAnalyticsThunk: createThunk('@test/initAnalytics', () => mockInitAnalytics()),
    };
});

jest.mock('@suite-native/settings', () => ({
    selectEarnStakingWorkerBaseUrl: () => mockSelectEarnStakingWorkerBaseUrl(),
    selectEarnYieldWorkerBaseUrl: () => mockSelectEarnYieldWorkerBaseUrl(),
    selectIsOnboardingFinished: () => mockSelectIsOnboardingFinished(),
}));

// The real state package loads every reducer, which the partial mocks above cannot satisfy.
jest.mock('@suite-native-app/state', () => ({
    setIsAppShellReady: (payload: boolean) => ({ type: 'app/setIsAppShellReady', payload }),
}));

jest.mock('./postOnboardingInitThunk', () => {
    const { createThunk } = jest.requireActual('@trezor/redux-utils');

    return {
        postOnboardingInitThunk: createThunk('@test/postOnboardingInit', () => {
            mockInitializationOrder.push('postOnboardingInit');

            return mockPostOnboardingInit();
        }),
    };
});

const createThunkDependencies = () => {
    const getState = jest.fn<ApplicationInitThunkState, []>();
    const mockDispatch = createMockDispatch<ApplicationInitThunkState, ApplicationInitThunkDeps>({
        getState,
    });

    return { ...mockDispatch, getState };
};

describe(applicationInitThunk.name, () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockInitializationOrder.length = 0;
        mockPrepareCachedEnvData.mockResolvedValue(undefined);
        mockPostOnboardingInit.mockResolvedValue(undefined);
        mockSelectEarnYieldWorkerBaseUrl.mockReturnValue(undefined);
        mockSelectEarnStakingWorkerBaseUrl.mockReturnValue(undefined);
        mockSelectIsOnboardingFinished.mockReturnValue(true);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('fulfills without waiting for post-onboarding initialization', async () => {
        const postOnboardingInitDeferred = createDeferredPromise();
        mockPostOnboardingInit.mockReturnValue(postOnboardingInitDeferred.promise);
        const { actions, dispatch, onDispatch } = createThunkDependencies();
        const postOnboardingInitFinished = onDispatch((action, resolve) => {
            if (postOnboardingInitThunk.fulfilled.match(action)) {
                resolve();
            }
        });

        const result = await dispatch(applicationInitThunk());

        expect(applicationInitThunk.fulfilled.match(result)).toBe(true);
        expect(actions).toContainEqual(setIsAppShellReady(true));
        expect(mockInitDevices).toHaveBeenCalledTimes(1);
        expect(mockCreateImportedDevice).toHaveBeenCalledTimes(1);
        expect(mockPostOnboardingInit).toHaveBeenCalledTimes(1);
        expect(actions).not.toContainEqual(
            expect.objectContaining({ type: postOnboardingInitThunk.fulfilled.type }),
        );

        postOnboardingInitDeferred.resolve();
        await postOnboardingInitFinished;
    });

    it('configures the backends before post-onboarding initialization starts Connect', async () => {
        const { dispatch } = createThunkDependencies();

        await dispatch(applicationInitThunk());

        expect(mockInitializationOrder).toEqual(['configureBlockchain', 'postOnboardingInit']);
    });

    it('skips post-onboarding initialization until onboarding is finished', async () => {
        mockSelectIsOnboardingFinished.mockReturnValue(false);
        const { dispatch } = createThunkDependencies();

        const result = await dispatch(applicationInitThunk());

        expect(applicationInitThunk.fulfilled.match(result)).toBe(true);
        expect(mockConfigureBlockchain).toHaveBeenCalledTimes(1);
        expect(mockPostOnboardingInit).not.toHaveBeenCalled();
    });

    it('fulfills when configuring the backends fails', async () => {
        jest.spyOn(console, 'error').mockImplementation(() => undefined);
        mockConfigureBlockchain.mockRejectedValue(new Error('Configuration failed'));
        const { dispatch } = createThunkDependencies();

        const result = await dispatch(applicationInitThunk());

        expect(applicationInitThunk.fulfilled.match(result)).toBe(true);
        expect(console.error).toHaveBeenCalledTimes(1);
    });
});
