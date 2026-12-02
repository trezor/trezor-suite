import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { MODAL_CONTEXT_NONE, modalReducer, openModal } from '@suite/modal';
import { recoveryReducer, recoverySlice } from '@suite/recovery';
import { routerReducer } from '@suite/router';
import { createRouterStateMockForRoute, mockSuiteRouterHistory } from '@suite/router/mocks';
import { deviceInitialState } from '@suite-common/device';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { isDeviceAcquired } from '@suite-common/suite-utils';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import TrezorConnect from '@trezor/connect';
import { createDeferred } from '@trezor/utils';

import onboardingReducer, {
    onboardingInitialState,
} from '#src/reducers/onboarding/onboardingReducer';
import { type OnboardingRootState } from '#src/reducers/onboarding/onboardingState';

import {
    type RerunRecoveryThunkDeps,
    type RerunRecoveryThunkState,
    rerunRecoveryThunk,
} from './onboardingActions';

type RecoveryResumeTestState = RerunRecoveryThunkState & OnboardingRootState;

const device = mockSuiteDevice(
    { mode: 'initialize', connected: true, available: true },
    { initialized: false, recovery_status: 'Recovery' },
);
if (!isDeviceAcquired(device)) throw new Error('Recovery fixture must be acquired.');

const setup = (blockedByModal = false) => {
    const initialState: RecoveryResumeTestState = {
        router: createRouterStateMockForRoute('suite-index'),
        modal: { context: MODAL_CONTEXT_NONE },
        onboarding: onboardingInitialState,
        recovery: recoverySlice.getInitialState(),
        device: { ...deviceInitialState, selectedDevice: device },
    };
    if (blockedByModal)
        initialState.modal = modalReducer(
            initialState.modal,
            openModal({ type: 'disable-tor', decision: createDeferred<boolean>() }),
        );

    return createTestCompositionRoot<RerunRecoveryThunkDeps, RecoveryResumeTestState>({
        preloadedState: initialState,
        reducer: (state = initialState, action) => ({
            ...state,
            router: routerReducer(state.router, action),
            onboarding: onboardingReducer(state.onboarding, action),
            recovery: recoveryReducer(state.recovery, action),
        }),
        services: () => ({
            analytics: mockDesktopAnalytics(),
            suiteRouterHistory: mockSuiteRouterHistory(),
        }),
    }).services.store;
};

describe(rerunRecoveryThunk.name, () => {
    beforeEach(() => {
        jest.spyOn(TrezorConnect, 'getFeatures').mockResolvedValue({
            success: true,
            payload: device.features,
        });
        jest.spyOn(TrezorConnect, 'recoveryDevice').mockResolvedValue({
            success: true,
            payload: { message: 'Success' },
        });
    });
    afterEach(() => jest.restoreAllMocks());

    it('does not activate onboarding when navigation is blocked by a modal', async () => {
        const store = setup(true);
        const initial = store.getState().onboarding;

        await store.dispatch(rerunRecoveryThunk());

        expect(store.getState().router.app).not.toBe('onboarding');
        expect(store.getState().onboarding).toEqual(initial);
    });

    it('only activates recovery after entering the onboarding route', async () => {
        const store = setup();
        const activeOutsideOnboarding: string[] = [];
        const unsubscribe = store.subscribe(() => {
            if (
                store.getState().onboarding.isActive &&
                store.getState().router.app !== 'onboarding'
            )
                activeOutsideOnboarding.push(store.getState().router.app);
        });

        await store.dispatch(rerunRecoveryThunk());
        unsubscribe();

        expect(activeOutsideOnboarding).toEqual([]);
        expect(store.getState().router.app).toBe('onboarding');
        expect(store.getState().onboarding).toMatchObject({
            isActive: true,
            activeStepId: 'recovery',
            path: ['recovery'],
        });
    });
});
