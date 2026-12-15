import { type Middleware, isAction } from '@reduxjs/toolkit';

import { mock } from '@trezor/dependency-injection';
import { isCodesignBuild } from '@trezor/env-utils';

import { type ReduxLoggerStorage } from './createReduxLogger';
import { type ReduxStoreDeps, createReduxStore } from './createReduxStore';
import { extraDependencies } from './extraDependencies';
import { rootReducer } from './store';
import { type SuiteServices } from './suiteServices';

jest.mock('@trezor/env-utils', () => ({
    ...jest.requireActual('@trezor/env-utils'),
    isCodesignBuild: jest.fn(),
}));

const createDeps = (): ReduxStoreDeps => ({
    reducer: rootReducer,
    extraDependencies,
    reduxLoggerStorage: {
        getItem: mock<ReduxLoggerStorage['getItem']>(() => null),
        setItem: mock<ReduxLoggerStorage['setItem']>(),
        removeItem: mock<ReduxLoggerStorage['removeItem']>(),
    },
});

describe(createReduxStore.name, () => {
    describe('in a codesigned build', () => {
        beforeEach(() => {
            jest.mocked(isCodesignBuild).mockReturnValue(true);
        });

        it('has no automation middleware slot', () => {
            const { addAutomationMiddleware } = createReduxStore(createDeps());

            expect(addAutomationMiddleware).toBeUndefined();
        });
    });

    describe('in a build that is not codesigned', () => {
        beforeEach(() => {
            jest.mocked(isCodesignBuild).mockReturnValue(false);
        });

        it('passes the actions dispatched after a middleware joined the automation slot to it', () => {
            const { store, injectServicesIntoReduxExtra, addAutomationMiddleware } =
                createReduxStore(createDeps());
            // Every dispatch needs injected services, but these test actions reach none of them,
            // so a typed mock of every app service would be noise.
            injectServicesIntoReduxExtra({} as SuiteServices);
            const seenTypes: string[] = [];
            const automationMiddleware: Middleware = () => next => action => {
                if (isAction(action)) {
                    seenTypes.push(action.type);
                }

                return next(action);
            };

            expect(addAutomationMiddleware).toBeDefined();

            store.dispatch({ type: '@test/automation/before-join' });
            addAutomationMiddleware?.(automationMiddleware);
            store.dispatch({ type: '@test/automation/after-join' });

            expect(seenTypes).toEqual(['@test/automation/after-join']);
        });
    });
});
