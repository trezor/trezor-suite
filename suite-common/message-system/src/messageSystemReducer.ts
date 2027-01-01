import { type PayloadAction, type UnknownAction } from '@reduxjs/toolkit';

import {
    type MessageIntent,
    type MessageSystemState,
    applyMessageIntent,
    applyVerifiedConfig,
    messageSystemInitialState,
} from '@suite-common/message-system-core';
import { type ActionTypesDep, createReducerWithExtraDeps } from '@trezor/redux-utils';

import { ACTION_PREFIX, messageSystemActions } from './messageSystemActions';

export { messageSystemInitialState };

type StorageLoadMessageSystemAction = PayloadAction<{
    messageSystem?: Partial<MessageSystemState>;
}>;

export const messageSystemPersistedWhitelist: Array<keyof MessageSystemState> = [
    'config',
    'signedConfig',
    'currentSequence',
    'dismissedMessages',
    'configSource',
    'manuallyAddedExperimentIds',
];

export const getMessageIntent = (action: UnknownAction): MessageIntent | undefined => {
    if (!action.type.startsWith(ACTION_PREFIX)) return;

    if (messageSystemActions.dismissMessage.match(action))
        return { kind: 'dismissMessage', payload: action.payload };
    if (messageSystemActions.setConfigSource.match(action))
        return { kind: 'setConfigSource', payload: action.payload };
    if (messageSystemActions.addMessage.match(action))
        return { kind: 'addMessage', payload: action.payload };
    if (messageSystemActions.removeMessage.match(action))
        return { kind: 'removeMessage', payload: action.payload };
    if (messageSystemActions.addExperiment.match(action))
        return { kind: 'addExperiment', payload: action.payload };
    if (messageSystemActions.removeExperiment.match(action))
        return { kind: 'removeExperiment', payload: action.payload };
    if (messageSystemActions.setExperimentInclusionOverride.match(action))
        return { kind: 'setExperimentInclusionOverride', payload: action.payload };
    if (messageSystemActions.clearExperimentInclusionOverride.match(action))
        return { kind: 'clearExperimentInclusionOverride', payload: action.payload };
};

export type MessageSystemReducerDeps = ActionTypesDep<'storageLoad'>;

export const prepareMessageSystemReducer = createReducerWithExtraDeps(
    messageSystemInitialState,
    (builder, extra: MessageSystemReducerDeps) => {
        builder
            .addCase(messageSystemActions.fetchSuccess, (state, { payload }) => {
                const { timestamp } = payload;
                state.timestamp = timestamp;
                if (payload.signedConfig !== undefined) state.signedConfig = payload.signedConfig;
            })
            .addCase(messageSystemActions.fetchSuccessUpdate, (state, { payload }) =>
                applyVerifiedConfig(state, payload),
            )
            .addCase(messageSystemActions.fetchError, state => {
                state.timestamp = 0;
            })
            .addCase(messageSystemActions.updateValidMessages, (state, { payload }) => {
                state.validMessages = payload;
            })
            .addCase(messageSystemActions.updateValidExperiments, (state, { payload }) => {
                state.validExperiments = payload;
            })
            .addMatcher(
                (action: UnknownAction): action is StorageLoadMessageSystemAction =>
                    action.type === extra.actionTypes.storageLoad,
                (state, action) => ({
                    ...state,
                    ...action.payload.messageSystem,
                }),
            )
            .addDefaultCase((state, action) => {
                const intent = getMessageIntent(action);
                if (intent) return applyMessageIntent(state, intent);
            });
    },
);
