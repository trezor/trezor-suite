import { type ReactNode } from 'react';
import { Provider as ReduxProvider } from 'react-redux';

import { createRoot } from 'react-dom/client';

import {
    type HydrateReduxStoreDep,
    type SuiteReduxStoreDep,
    type SuiteServices,
} from '@suite-app/app';
import { ServicesProvider } from '@trezor/dependency-injection';
import { LoadingScreen } from '@trezor/suite';

import { MainWeb } from './MainWeb';
import { initSentry } from './sentry';
import { preloadInitialPage } from './support/preloadInitialPage';
import { logXssWarning } from './support/xssWarning';

type WebAppDeps = {
    services: SuiteServices & SuiteReduxStoreDep & HydrateReduxStoreDep;
};

export type WebApp = (container: HTMLElement) => Promise<void>;

export type WebAppDep = { webApp: WebApp };

export const createWebApp =
    (deps: WebAppDeps): WebApp =>
    async container => {
        logXssWarning();
        preloadInitialPage(deps.services.suiteRouterHistory.getLocation());

        initSentry();

        const root = createRoot(container);
        /**
         * react-redux's Provider keeps the state it mounts with for the whole session, so it
         * mounts before the stored state loads. Later renders only swap its children.
         */
        const render = (children: ReactNode) =>
            root.render(
                <ServicesProvider services={deps.services}>
                    <ReduxProvider store={deps.services.store}>{children}</ReduxProvider>
                </ServicesProvider>,
            );

        // render simple loader with theme provider, wait for indexedDB
        render(<LoadingScreen />);

        await deps.services.hydrateReduxStore();

        deps.services.networks.loadNetworkModules();
        deps.services.staking.loadStakingProducts();

        render(<MainWeb />);
    };
