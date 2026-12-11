import {
    type Middleware,
    combineReducers,
    configureStore,
    createDynamicMiddleware,
} from '@reduxjs/toolkit';
import { createMemoryHistory } from 'history';

import { TOOL_DISCOVERY_EVENT, type ToolGroup } from '@suite/automation-tools';
import { modalReducer } from '@suite/modal';
import { type GotoThunkDeps, routerReducer } from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { type DeviceReducerState, deviceInitialState } from '@suite-common/device';
import { type AccountsRootState } from '@suite-common/wallet-core';
import { mock } from '@trezor/dependency-injection';
import { isCodesignBuild } from '@trezor/env-utils';

import { createEmptyStoragePayload } from '#src/storage/createEmptyStoragePayload';

import { registerSuiteAutomationTools } from './registerSuiteAutomationTools';
import {
    type AddAutomationMiddleware,
    type SuiteAutomationToolsDeps,
} from './registerSuiteAutomationToolsTypes';

jest.mock('@trezor/env-utils', () => ({
    ...jest.requireActual('@trezor/env-utils'),
    isCodesignBuild: jest.fn(),
}));

type DiscoveryEvent = CustomEvent & { respondWith?: (group: ToolGroup) => void };
type FlagsWindow = Window & { automationTools?: unknown };

const flagsWindow = window as FlagsWindow;

const createTestStore = (automationMiddleware: Middleware) => {
    const extra: GotoThunkDeps = { services: { suiteRouterHistory: mockSuiteRouterHistory() } };

    return configureStore({
        reducer: combineReducers({
            router: routerReducer,
            modal: modalReducer,
            device: (state: DeviceReducerState = deviceInitialState) => state,
            wallet: (state: AccountsRootState['wallet'] = { accounts: [] }) => state,
        }),
        middleware: getDefaultMiddleware =>
            getDefaultMiddleware({
                thunk: { extraArgument: extra },
                serializableCheck: false,
            }).concat(automationMiddleware),
    });
};

const createDeps = (): SuiteAutomationToolsDeps => {
    const automationMiddleware = createDynamicMiddleware();

    return {
        store: createTestStore(automationMiddleware.middleware),
        history: createMemoryHistory(),
        connect: { getAccountInfo: () => undefined },
        desktopApi: { appRestart: () => undefined },
        addAutomationMiddleware: automationMiddleware.addMiddleware,
    };
};

const discover = () => {
    const groups: ToolGroup[] = [];
    const event = new CustomEvent(TOOL_DISCOVERY_EVENT) as DiscoveryEvent;
    event.respondWith = group => {
        groups.push(group);
    };
    window.dispatchEvent(event);

    return groups;
};

const getTool = (group: ToolGroup | undefined, name: string) => {
    const tool = group?.tools.find(candidate => candidate.name === name);
    if (!tool) {
        throw new Error(`missing tool ${name}`);
    }

    return tool;
};

describe(registerSuiteAutomationTools.name, () => {
    beforeEach(() => {
        flagsWindow.automationTools = true;
    });

    afterEach(() => {
        delete flagsWindow.automationTools;
    });

    describe('in a codesigned build', () => {
        beforeEach(() => {
            jest.mocked(isCodesignBuild).mockReturnValue(true);
        });

        it('answers no discovery event and records no actions even with the switch on', () => {
            const addAutomationMiddleware = mock<AddAutomationMiddleware>();

            const unregister = registerSuiteAutomationTools({
                ...createDeps(),
                addAutomationMiddleware,
            });

            expect(discover()).toEqual([]);
            expect(addAutomationMiddleware).not.toHaveBeenCalled();

            unregister();
        });
    });

    describe('in a build that is not codesigned', () => {
        beforeEach(() => {
            jest.mocked(isCodesignBuild).mockReturnValue(false);
        });

        it('answers the discovery event with the suite group wired to the store and services', async () => {
            const deps = createDeps();
            const { store, history, connect, desktopApi } = deps;

            const unregister = registerSuiteAutomationTools(deps);
            const [group] = discover();

            expect(group?.name).toBe('suite');
            expect(getTool(group, 'suite.ready').execute({})).toEqual({
                ready: false,
                marks: { 'suite:init': null, 'suite:ready': null, 'suite:interactive': null },
                route: null,
            });

            await getTool(group, 'suite.goto').execute({ routeName: 'settings-index' });

            expect(getTool(group, 'suite.ready').execute({})).toMatchObject({
                ready: false,
                route: 'settings-index',
            });
            expect(getTool(group, 'suite.services').execute({ name: 'store' })).toBe(store);
            expect(getTool(group, 'suite.services').execute({ name: 'connect' })).toBe(connect);
            expect(getTool(group, 'suite.services').execute({ name: 'desktopApi' })).toBe(
                desktopApi,
            );
            expect(getTool(group, 'suite.services').execute({ name: 'history' })).toBe(history);
            expect(getTool(group, 'suite.storageDefaults').execute({})).toEqual(
                createEmptyStoragePayload(),
            );

            unregister();

            expect(discover()).toEqual([]);
        });

        it('logs the types of the actions dispatched once the tools loaded', () => {
            const deps = createDeps();
            deps.store.dispatch({ type: '@test/automation/before-load' });

            const unregister = registerSuiteAutomationTools(deps);
            deps.store.dispatch({
                type: '@test/automation/after-load',
                payload: { address: 'not logged' },
            });
            const [group] = discover();
            const actions = getTool(group, 'suite.actions');

            expect(actions.execute({ action: 'read' })).toHaveProperty('entries', [
                { type: '@test/automation/after-load', time: expect.any(Number) },
            ]);
            expect(actions.execute({ action: 'count', prefix: '@test/' })).toMatchObject({
                counts: { '@test/automation/after-load': 1 },
                total: 1,
            });

            unregister();
        });
    });
});
