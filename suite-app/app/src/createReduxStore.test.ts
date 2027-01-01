import { type UnknownAction, isAction } from '@reduxjs/toolkit';

import { PAYMENT_REQUEST_BUTTON_NAMES } from '@suite-common/wallet-core';
import { UI_EVENTS, isUiEventOfType } from '@trezor/connect';
import { createMockDeps } from '@trezor/dependency-injection';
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
    reduxLoggerStorage: createMockDeps<ReduxLoggerStorage>({
        getItem: () => null,
        setItem: null,
        removeItem: null,
    }),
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

        it('passes an action the app middleware stops to the automation slot', () => {
            const { store, injectServicesIntoReduxExtra, addAutomationMiddleware } =
                createReduxStore(createDeps());
            // This action reaches no app service, so an empty services object is enough.
            injectServicesIntoReduxExtra({} as SuiteServices);
            const seenCodes: unknown[] = [];
            addAutomationMiddleware?.(() => next => action => {
                if (isAction(action) && isUiEventOfType(action, UI_EVENTS.BUTTON_REQUEST)) {
                    seenCodes.push(action.payload.code);
                }

                return next(action);
            });
            const paymentRequest: UnknownAction = {
                type: UI_EVENTS.BUTTON_REQUEST,
                payload: { code: 'ButtonRequest_Other', name: PAYMENT_REQUEST_BUTTON_NAMES[0] },
            };

            // The button request middleware stops it and re-dispatches it as ButtonRequest_SignTx.
            store.dispatch(paymentRequest);

            expect(seenCodes).toEqual(['ButtonRequest_Other', 'ButtonRequest_SignTx']);
        });
    });
});
