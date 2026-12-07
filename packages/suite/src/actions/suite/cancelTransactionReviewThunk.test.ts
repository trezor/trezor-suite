import { combineReducers } from '@reduxjs/toolkit';

import {
    MODAL_OPEN_USER_CONTEXT,
    type ModalRootState,
    closeModal,
    modalReducer,
    openDeferredModal,
    openModal,
} from '@suite/modal';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';

import { cancelTransactionReviewThunk } from './cancelTransactionReviewThunk';

const createStore = () =>
    createTestCompositionRoot<void, ModalRootState>({
        reducer: combineReducers({ modal: modalReducer }),
        serializableCheck: {
            ignoredActions: [MODAL_OPEN_USER_CONTEXT],
            ignoredPaths: ['modal.payload.decision', 'modal.cancelOnDisconnect'],
        },
    }).services.store;

describe('cancelTransactionReviewThunk', () => {
    it('answers the pending transaction review as cancelled and closes it', async () => {
        const store = createStore();
        const decision = store.dispatch(
            openDeferredModal(
                { type: 'review-transaction' },
                { devicePath: mockSuiteDevice().path, cancelWith: false },
            ),
        );
        store.clearActions();

        store.dispatch(cancelTransactionReviewThunk());

        await expect(decision).resolves.toBe(false);
        expect(store.getActions()).toEqual([closeModal()]);
    });

    it('does nothing when another modal is open', () => {
        const store = createStore();
        store.dispatch(openModal({ type: 'add-account', device: mockSuiteDevice() }));
        store.clearActions();

        store.dispatch(cancelTransactionReviewThunk());

        expect(store.getActions()).toEqual([]);
    });
});
