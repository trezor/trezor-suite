import { Provider as ReduxProvider } from 'react-redux';

import { createRoot } from 'react-dom/client';

import {
    type HydrateReduxStoreDep,
    type SuiteReduxStoreDep,
    type SuiteServices,
} from '@suite-app/app';
import { ServicesProvider } from '@trezor/dependency-injection';
import {
    type BioAuthDep,
    LoadingScreen,
    StartupLockScreen,
    resetSuiteAppThunk,
} from '@trezor/suite';

import { MainWeb } from './MainWeb';
import { initSentry } from './sentry';
import { logXssWarning } from './support/xssWarning';

type WebAppDeps = {
    services: SuiteServices & SuiteReduxStoreDep & HydrateReduxStoreDep & BioAuthDep;
};

export type WebApp = (container: HTMLElement) => Promise<void>;

export type WebAppDep = { webApp: WebApp };

export const createWebApp =
    (deps: WebAppDeps): WebApp =>
    async container => {
        logXssWarning();

        initSentry();

        // render simple loader with theme provider without redux, wait for indexedDB
        const root = createRoot(container);
        root.render(<LoadingScreen />);

        // With the app lock on, the storage holds data encrypted with the passkey. Unlocking first
        // asks the passkey from the user's click, and the storage then decrypts with the loaded key.
        const { bioAuth, store } = deps.services;
        if ((await bioAuth.getSettings()).enabled) {
            await new Promise<void>(resolve => {
                root.render(
                    <StartupLockScreen
                        queryClient={deps.services.queryClient}
                        onUnlock={async () => {
                            const result = await bioAuth.validate({ message: '' });
                            if (result.success) {
                                resolve();
                            }
                        }}
                        onDeleteLocalData={() => store.dispatch(resetSuiteAppThunk())}
                    />,
                );
            });
            root.render(<LoadingScreen />);
        }

        await deps.services.hydrateReduxStore();

        deps.services.networks.loadNetworkModules();
        deps.services.staking.loadStakingProducts();

        root.render(
            <ServicesProvider services={deps.services}>
                <ReduxProvider store={deps.services.store}>
                    <MainWeb />
                </ReduxProvider>
            </ServicesProvider>,
        );
    };
