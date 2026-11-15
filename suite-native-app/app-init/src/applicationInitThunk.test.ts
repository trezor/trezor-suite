import { configureBlockchainThunk } from '@suite-common/wallet-core';
import { setIsAppBootstrapped } from '@suite-native-app/state';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import {
    type ApplicationInitThunkDeps,
    type ApplicationInitThunkState,
    applicationInitThunk,
} from './applicationInitThunk';
import { postOnboardingInitThunk } from './postOnboardingInitThunk';

const mockConfigureBlockchain = jest.fn();
const mockIsOnboardingFinished = jest.fn();
const mockPostOnboardingInit = jest.fn();

jest.mock('@suite-common/message-system', () => {
    const { createThunk } = jest.requireActual('@trezor/redux-utils');

    return {
        prepareCachedEnvData: () => Promise.resolve(),
        initMessageSystemThunk: createThunk('@test/initMessageSystem', () => {}),
    };
});

jest.mock('@suite-common/regions', () => {
    const { createThunk } = jest.requireActual('@trezor/redux-utils');

    return { initPresenceDetectionThunk: createThunk('@test/initPresenceDetection', () => {}) };
});

jest.mock('@suite-common/wallet-core', () => {
    const { createThunk } = jest.requireActual('@trezor/redux-utils');

    return {
        configureBlockchainThunk: createThunk('@test/configureBlockchain', () =>
            mockConfigureBlockchain(),
        ),
        initDevicesThunk: createThunk('@test/initDevices', () => {}),
        createImportedDeviceThunk: createThunk('@test/createImportedDevice', () => {}),
    };
});

jest.mock('@suite-native/analytics-redux', () => {
    const { createThunk } = jest.requireActual('@trezor/redux-utils');

    return { initAnalyticsThunk: createThunk('@test/initAnalytics', () => {}) };
});

jest.mock('@suite-native/settings', () => ({
    selectEarnStakingWorkerBaseUrl: () => undefined,
    selectEarnYieldWorkerBaseUrl: () => undefined,
    selectIsOnboardingFinished: () => mockIsOnboardingFinished(),
}));

// The real state package loads every reducer, which the partial mocks above cannot satisfy.
jest.mock('@suite-native-app/state', () => ({
    setIsAppBootstrapped: (payload: boolean) => ({ type: 'app/setIsAppBootstrapped', payload }),
}));

jest.mock('./postOnboardingInitThunk', () => {
    const { createThunk } = jest.requireActual('@trezor/redux-utils');

    return {
        postOnboardingInitThunk: createThunk('@test/postOnboardingInit', () =>
            mockPostOnboardingInit(),
        ),
    };
});

const dispatchApplicationInit = async () => {
    const getState = jest.fn<ApplicationInitThunkState, []>();
    const mockDispatch = createMockDispatch<ApplicationInitThunkState, ApplicationInitThunkDeps>({
        getState,
    });
    await mockDispatch.dispatch(applicationInitThunk());

    return mockDispatch;
};

const typesOf = (actions: unknown[]) =>
    actions.flatMap(action =>
        typeof action === 'object' &&
        action !== null &&
        'type' in action &&
        typeof action.type === 'string'
            ? [action.type]
            : [],
    );

describe(applicationInitThunk.name, () => {
    beforeEach(() => {
        mockConfigureBlockchain.mockReset();
        mockIsOnboardingFinished.mockReturnValue(true);
        mockPostOnboardingInit.mockResolvedValue(undefined);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('marks the app bootstrapped after configuring the backends, without waiting for post-onboarding init', async () => {
        mockPostOnboardingInit.mockReturnValue(new Promise(() => {}));

        const { actions } = await dispatchApplicationInit();

        const types = typesOf(actions);
        const configureIndex = types.indexOf(configureBlockchainThunk.fulfilled.type);
        const postOnboardingIndex = types.indexOf(postOnboardingInitThunk.pending.type);
        expect(configureIndex).toBeGreaterThan(-1);
        expect(configureIndex).toBeLessThan(postOnboardingIndex);
        expect(actions).toContainEqual(setIsAppBootstrapped(true));
        expect(types).not.toContain(postOnboardingInitThunk.fulfilled.type);
    });

    it('skips post-onboarding init until onboarding is finished', async () => {
        mockIsOnboardingFinished.mockReturnValue(false);

        const { actions } = await dispatchApplicationInit();

        expect(typesOf(actions)).not.toContain(postOnboardingInitThunk.pending.type);
        expect(actions).toContainEqual(setIsAppBootstrapped(true));
    });

    it('still bootstraps and logs a fixed error when configuring the backends fails', async () => {
        jest.spyOn(console, 'error').mockImplementation(() => undefined);
        mockConfigureBlockchain.mockRejectedValue(new Error('https://custom.invalid failed'));

        const { actions } = await dispatchApplicationInit();

        expect(actions).toContainEqual(setIsAppBootstrapped(true));
        expect(console.error).toHaveBeenCalledWith('Blockchain configuration failed');
    });
});
