import { type PropsWithChildren, memo, useEffect } from 'react';
import { useSelector } from 'react-redux';

import { selectShouldDisplayDeviceCompromisedOnRoute } from '@suite/authenticity-checks';
import { injectDesktopApi } from '@suite/desktop-app-api';
import { useDevice } from '@suite/device';
import { KillswitchMessageScreen } from '@suite/message-system';
import {
    selectHasRoute,
    selectIsForegroundApp,
    selectIsOnboardingSettings,
    selectRouterApp,
    selectRouterLoaded,
} from '@suite/router';
import {
    SuiteLifecycleMark,
    markSuiteLifecycle,
    selectSuiteLifecycle,
} from '@suite/suite-lifecycle';
import { Onboarding } from '@suite-app/module-onboarding';
import { selectHasUserAllowedTracking } from '@suite-common/analytics-redux';
import {
    useReportDeviceCompromised,
    useRetryFwAuthenticityChecks,
} from '@suite-common/firmware-authenticity';
import { selectActiveKillswitchMessage } from '@suite-common/message-system';
import { getIsFactoryResetDevice } from '@suite-common/suite-utils';
import { Card } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import {
    ErrorPage,
    InteractiveDeviceChecksFlow,
    PrerequisitesGuide,
    analyticsActions,
    initThunk,
    selectIsInteractiveDeviceChecksFlowDisplayed,
    selectIsOnboardingDeviceDisconnected,
    selectPrerequisite,
    useAppShortcuts,
    useDeviceCompromisedNotification,
    useGuideDesktopMenu,
    useGuideKeyboard,
    useWindowVisibility,
} from '@trezor/suite';

import { AnalyticsConsentScreen } from './AnalyticsConsentScreen';
import { DatabaseCorruptedModal } from './DatabaseCorruptedModal';
import { DatabaseUpgradeModal } from './DatabaseUpgradeModal';
import { DeviceCompromisedScreen } from './DeviceCompromisedScreen';
import { InitialLoading } from './InitialLoading';
import { OnboardingSettingsGuard } from './OnboardingSettingsGuard';
import { useWaitForTransport } from './useWaitForTransport';
import { OnboardingSidebar } from '../layouts/Sidebar/OnboardingSidebar';
import { DefaultSidebar } from '../layouts/Sidebar/Sidebar';
import { SuiteLayout } from '../layouts/SuiteLayout';
import { WelcomeLayout } from '../layouts/WelcomeLayout';
import { WelcomeLayoutWithoutModalSwitcher } from '../layouts/WelcomeLayoutWithoutModalSwitcher';

const defaultSidebar = <DefaultSidebar />;

// Preloader is a top level wrapper used in _app.tsx.
// Decides which content should be displayed basing on route and prerequisites.
// Memoised so that a re-render above it (Main) does not cascade through the whole app.
export const Preloader = memo(({ children }: PropsWithChildren) => {
    const lifecycle = useSelector(selectSuiteLifecycle);
    const isRouterLoaded = useSelector(selectRouterLoaded);
    const routerApp = useSelector(selectRouterApp);
    const isForegroundApp = useSelector(selectIsForegroundApp);
    const isOnboardingSettings = useSelector(selectIsOnboardingSettings);
    const isOnboardingDeviceDisconnected = useSelector(selectIsOnboardingDeviceDisconnected);
    const hasRoute = useSelector(selectHasRoute);
    const prerequisite = useSelector(selectPrerequisite);
    const shouldDisplayDeviceCompromisedOnRoute = useSelector(
        selectShouldDisplayDeviceCompromisedOnRoute,
    );
    const killswitch = useSelector(selectActiveKillswitchMessage);

    const analyticsDecision = useSelector(selectHasUserAllowedTracking);
    const isAnalyticsConsentConfirmed = analyticsDecision !== undefined;

    const waitForTransport = useWaitForTransport();
    // Connect has not emitted "TRANSPORT" or the initial devices yet, which can take a while.
    const isInitialLoading = lifecycle.status !== 'ready' || !isRouterLoaded || waitForTransport;

    const { device } = useDevice();
    useReportDeviceCompromised({ device });
    useDeviceCompromisedNotification();

    const { dispatch, desktopApi } = useServices(injectDispatch, injectDesktopApi);
    useRetryFwAuthenticityChecks();

    useEffect(() => {
        // Analytics needs to be resolved before we show anything to the user. Until this is solved,
        // we do not initialize anything. Especially nothing related to the devices/connect. With THP,
        // the autoconnect flow may be automatically triggered, resulting in Suite vs. Device Screen inconsistency.
        dispatch(analyticsActions.initThunk());
    }, [dispatch]);

    useEffect(() => {
        if (analyticsDecision !== undefined) {
            if (desktopApi.available) desktopApi.confirmAnalyticsDecision(analyticsDecision);
            dispatch(initThunk());
        }
    }, [dispatch, desktopApi, analyticsDecision]);

    useEffect(() => {
        // The loading screen is gone: mark it for readers without store access.
        if (!isInitialLoading) {
            markSuiteLifecycle(SuiteLifecycleMark.Interactive);
        }
    }, [isInitialLoading]);

    const isInteractiveDeviceChecksFlowDisplayed = useSelector(
        selectIsInteractiveDeviceChecksFlowDisplayed,
    );

    const isOnboarding = routerApp === 'onboarding';
    const isStartingOnboarding =
        isInteractiveDeviceChecksFlowDisplayed &&
        (device?.features?.initialized === false || getIsFactoryResetDevice(device));

    // Register keyboard handlers for opening/closing Guide using keyboard
    useGuideKeyboard();
    // Open the Guide from the desktop application menu (Help)
    useGuideDesktopMenu();
    // App-wide keyboard shortcuts; mounted here so they work regardless of the active
    // layout (e.g. also on the device-prerequisite screen). Each shortcut self-guards
    // on whether a device/account is required.
    useAppShortcuts();
    useWindowVisibility();

    // Failed storage loading also prevents persisted analytics consent from loading.
    // Show the failure before consent so it cannot hide the database error.
    if (lifecycle.status === 'db-corrupted') {
        return <DatabaseCorruptedModal />;
    }
    if (lifecycle.status === 'db-error') {
        return <DatabaseUpgradeModal variant={lifecycle.error} />;
    }

    if (!isAnalyticsConsentConfirmed) {
        return <AnalyticsConsentScreen />;
    }

    if (lifecycle.status === 'connect-init-error') {
        throw new Error(lifecycle.error);
    }

    if (killswitch) {
        return <KillswitchMessageScreen />;
    }

    if (isInitialLoading) {
        // TODO: multiplied by 5, temporarily. Now initActions incorrectly awaits altcoin specific logic which can trigger this timeout easily for bigger accounts
        return <InitialLoading timeout={90 * 5} />;
    }

    if (shouldDisplayDeviceCompromisedOnRoute) {
        return <DeviceCompromisedScreen />;
    }

    if (isOnboarding || isStartingOnboarding) return <Onboarding sidebar={<OnboardingSidebar />} />;
    if (isOnboardingSettings) {
        return (
            <SuiteLayout
                sidebar={<OnboardingSidebar />}
                hideGuideButton={!isOnboardingDeviceDisconnected}
            >
                <OnboardingSettingsGuard>{children}</OnboardingSettingsGuard>
            </SuiteLayout>
        );
    }

    if (isInteractiveDeviceChecksFlowDisplayed) {
        return (
            <WelcomeLayoutWithoutModalSwitcher>
                <InteractiveDeviceChecksFlow />
            </WelcomeLayoutWithoutModalSwitcher>
        );
    }

    if (isForegroundApp) {
        return <SuiteLayout sidebar={defaultSidebar}>{children}</SuiteLayout>;
    }

    // display prerequisite for regular application as page view
    // Fullscreen Apps should handle prerequisites by themselves!!!
    if (prerequisite !== null) {
        return (
            <WelcomeLayout showAccounts={false}>
                <Card paddingType="large">
                    <PrerequisitesGuide />
                </Card>
            </WelcomeLayout>
        );
    }

    // route does not exist, display error page in fullscreen mode
    // because if it is handled by Router it is wrapped in SuiteLayout
    if (!hasRoute) {
        return <ErrorPage />;
    }

    // everything is set.
    return <SuiteLayout sidebar={defaultSidebar}>{children}</SuiteLayout>;
});

Preloader.displayName = 'Preloader';
