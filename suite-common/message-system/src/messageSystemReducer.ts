import { type PayloadAction, type UnknownAction } from '@reduxjs/toolkit';

import { messageSystemInitialState as initialState } from '@suite-common/message-system-core';
import { type ActionTypesDep, createReducerWithExtraDeps } from '@trezor/redux-utils';

import { messageSystemActions } from './messageSystemActions';
import { type MessageSystemState } from './messageSystemTypes';

export const messageSystemInitialState = initialState;

type StorageLoadMessageSystemAction = PayloadAction<{
    messageSystem?: Partial<MessageSystemState>;
}>;

export const messageSystemPersistedWhitelist: Array<keyof MessageSystemState> = [
    'config',
    'signedConfig',
    'pendingAdditions',
    'manuallyAddedMessageIds',
    'currentSequence',
    'dismissedMessages',
    'configSource',
    'manuallyAddedExperimentIds',
];

export type MessageSystemReducerDeps = ActionTypesDep<'storageLoad'>;

export const prepareMessageSystemReducer = createReducerWithExtraDeps(
    initialState,
    (builder, extra: MessageSystemReducerDeps) => {
        builder
            .addCase(messageSystemActions.snapshot, (_state, { payload }) => payload)
            .addMatcher(
                (action: UnknownAction): action is StorageLoadMessageSystemAction =>
                    action.type === extra.actionTypes.storageLoad,
                (state, action) => ({
                    ...state,
                    ...action.payload.messageSystem,
                }),
            );
    },
);
