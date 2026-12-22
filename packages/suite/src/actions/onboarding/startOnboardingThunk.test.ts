import { events } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { MODAL_CONTEXT_NONE, modalReducer, openModal } from '@suite/modal';
import { recoverySlice } from '@suite/recovery';
import { routerReducer } from '@suite/router';
import { createRouterStateMockForRoute, mockSuiteRouterHistory } from '@suite/router/mocks';
import { deviceInitialState } from '@suite-common/device';
import { defaultDevicePersistentData, mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { DeviceModelInternal } from '@trezor/device-utils';
import { createMockDispatch } from '@trezor/redux-utils/mocks';
import { createDeferred } from '@trezor/utils';

import onboardingReducer, {
    onboardingInitialState,
} from '#src/reducers/onboarding/onboardingReducer';

import { enableOnboardingReducer, goToStep, resetOnboarding } from './onboardingActions';
import {
    type StartOnboardingParams,
    type StartOnboardingThunkDeps,
    type StartOnboardingThunkState,
    startOnboardingThunk,
} from './startOnboardingThunk';

const getInitialState = (): StartOnboardingThunkState => ({
    modal: { context: MODAL_CONTEXT_NONE },
    router: createRouterStateMockForRoute('suite-index'),
    device: {
        ...deviceInitialState,
        selectedDevice: mockSuiteDevice(
            { connected: true, mode: 'initialize' },
            { initialized: false, internal_model: DeviceModelInternal.T3B1 },
        ),
    },
    persistentDeviceData: { devices: [] },
    onboarding: onboardingInitialState,
    recovery: recoverySlice.getInitialState(),
});

const runStartOnboarding = async (
    state: StartOnboardingThunkState,
    params?: StartOnboardingParams,
) => {
    const extra: StartOnboardingThunkDeps = {
        services: {
            suiteRouterHistory: mockSuiteRouterHistory(),
            analytics: mockDesktopAnalytics(),
        },
    };
    const navigate = jest.spyOn(extra.services.suiteRouterHistory, 'navigate');
    let current = state;
    const getState = () => current;
    const { actions, dispatch, onDispatch } = createMockDispatch({ getState, extra });
    const subscription = onDispatch(action => {
        current = {
            ...current,
            router: routerReducer(current.router, action),
            onboarding: onboardingReducer(current.onboarding, action),
        };
    });

    await startOnboardingThunk(params)(dispatch, getState, extra);
    subscription.unsubscribe();

    return { actions, navigate, state: current, analytics: extra.services.analytics };
};

describe('startOnboardingThunk', () => {
    it('clears unfinished onboarding state when starting from another route', async () => {
        const initial = getInitialState();
        initial.onboarding = {
            ...initial.onboarding,
            isActive: true,
            path: ['recovery'],
            activeStepId: 'set-pin',
            onboardingAnalytics: { seed: 'recovery-in-progress' },
        };
        const { actions, state } = await runStartOnboarding(initial);

        expect(actions).toContainEqual(resetOnboarding());
        expect(state.onboarding.path).toEqual([]);
        expect(state.onboarding.onboardingAnalytics.seed).toBeUndefined();
    });

    it('does not activate or report a start while a modal is open', async () => {
        const initial = getInitialState();
        initial.modal = modalReducer(
            initial.modal,
            openModal({ type: 'disable-tor', decision: createDeferred<boolean>() }),
        );

        const { state, analytics } = await runStartOnboarding(initial);

        expect(state.onboarding).toBe(initial.onboarding);
        expect(analytics.report).not.toHaveBeenCalled();
    });

    it('initializes a direct onboarding route using the saved Device Visual Check', async () => {
        const initial = getInitialState();
        initial.router = createRouterStateMockForRoute('onboarding-index');
        initial.persistentDeviceData.devices = [defaultDevicePersistentData];

        const { state, analytics } = await runStartOnboarding(initial);

        expect(state.onboarding.isActive).toBe(true);
        expect(state.onboarding.activeStepId).toBe('firmware');
        expect(analytics.report).toHaveBeenCalledWith({
            type: 'onboarding/step-viewed',
            payload: { stepName: 'firmware', stepIndex: 2, platform: 'desktop' },
        });
    });

    it('releases a foreground router lock before starting', async () => {
        const initial = getInitialState();
        initial.router = { ...initial.router, locked: true };

        const { state } = await runStartOnboarding(initial);

        expect(state.router.app).toBe('onboarding');
        expect(state.onboarding.isActive).toBe(true);
    });

    it('preserves timing and recovery data when resuming recovery', async () => {
        const initial = getInitialState();
        initial.recovery = { ...initial.recovery, status: 'in-progress' };
        initial.onboarding = {
            ...initial.onboarding,
            path: ['recovery'],
            onboardingAnalytics: { startTime: 123, seed: 'recovery-in-progress' },
        };

        const { state, analytics } = await runStartOnboarding(initial);

        expect(analytics.report).not.toHaveBeenCalledWith(
            expect.objectContaining({ type: events.deviceSetupStartedEvent.name }),
            expect.anything(),
        );
        expect(state.onboarding.path).toEqual(['recovery']);
        expect(state.onboarding.onboardingAnalytics).toEqual(
            initial.onboarding.onboardingAnalytics,
        );
    });

    it.each([false, true])(
        'returns an onboarding route with an initialized device to connection checks (restart=%s)',
        async shouldRestart => {
            const initial = getInitialState();
            initial.router = createRouterStateMockForRoute('onboarding-index');
            initial.onboarding = { ...initial.onboarding, isActive: shouldRestart };
            initial.device.selectedDevice = mockSuiteDevice({ connected: true });

            const { state, analytics } = await runStartOnboarding(initial, { shouldRestart });

            expect(state.router.app).not.toBe('onboarding');
            expect(state.onboarding.isActive).toBe(false);
            expect(analytics.report).not.toHaveBeenCalled();
        },
    );

    it('starts manual inspection for a fresh bootloader without a device ID', async () => {
        const initial = getInitialState();
        initial.device.selectedDevice = mockSuiteDevice(
            { connected: true, mode: 'bootloader', firmware: 'none' },
            {
                initialized: false,
                bootloader_mode: true,
                firmware_present: false,
                device_id: null,
            },
        );

        const { state } = await runStartOnboarding(initial);

        expect(state.onboarding.isActive).toBe(true);
        expect(state.onboarding.activeStepId).toBe('security-check');
    });

    it('requires manual inspection again after a factory reset', async () => {
        const state = getInitialState();
        state.device.selectedDevice = mockSuiteDevice(
            { connected: true, mode: 'bootloader' },
            { initialized: false, bootloader_mode: true, firmware_present: false },
        );
        state.persistentDeviceData.devices = [defaultDevicePersistentData];

        const { actions } = await runStartOnboarding(state);

        expect(actions).toContainEqual(goToStep('security-check'));
    });

    it('leaves configured devices in the standalone connection-check flow', async () => {
        const state = getInitialState();
        state.device.selectedDevice = mockSuiteDevice({ connected: true });

        const { actions, navigate } = await runStartOnboarding(state);

        expect(actions).not.toContainEqual(enableOnboardingReducer(true));
        expect(navigate).not.toHaveBeenCalled();
    });

    it('does not restart an onboarding flow that is already open', async () => {
        const state = getInitialState();
        state.router = createRouterStateMockForRoute('onboarding-index');
        state.onboarding = { ...state.onboarding, isActive: true, activeStepId: 'set-pin' };

        const { actions, navigate } = await runStartOnboarding(state);

        expect(actions).not.toContainEqual(goToStep('security-check'));
        expect(navigate).not.toHaveBeenCalled();
    });

    it('respects the saved Device Visual Check when explicitly restarting an open onboarding flow', async () => {
        const state = getInitialState();
        state.router = createRouterStateMockForRoute('onboarding-index');
        state.persistentDeviceData.devices = [defaultDevicePersistentData];

        const { actions } = await runStartOnboarding(state, { shouldRestart: true });

        expect(actions).toEqual(
            expect.arrayContaining([
                resetOnboarding(),
                enableOnboardingReducer(true),
                goToStep('firmware'),
            ]),
        );
        expect(actions).not.toContainEqual(goToStep('security-check'));
    });
});
