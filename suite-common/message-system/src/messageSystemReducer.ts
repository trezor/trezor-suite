import { type PayloadAction, type UnknownAction } from '@reduxjs/toolkit';

import {
    type MessageSystemState,
    messageSystemInitialState,
} from '@suite-common/message-system-core';
import { type ActionTypesDep, createReducerWithExtraDeps } from '@trezor/redux-utils';

import { messageSystemActions } from './messageSystemActions';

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

const hasConditions = (conditions: unknown) =>
    Array.isArray(conditions) &&
    conditions.every(condition => condition && typeof condition === 'object');

const isUsableConfig = ({ actions, experiments }: NonNullable<MessageSystemState['config']>) =>
    Array.isArray(actions) &&
    actions.every(
        action => typeof action?.message?.id === 'string' && hasConditions(action.conditions),
    ) &&
    (experiments === undefined ||
        (Array.isArray(experiments) &&
            experiments.every(
                item => typeof item?.experiment?.id === 'string' && hasConditions(item.conditions),
            )));

export type MessageSystemReducerDeps = ActionTypesDep<'storageLoad'>;

export const prepareMessageSystemReducer = createReducerWithExtraDeps(
    messageSystemInitialState,
    (builder, extra: MessageSystemReducerDeps) => {
        builder
            .addCase(messageSystemActions.snapshot, (_state, { payload }) => payload)
            .addMatcher(
                (action: UnknownAction): action is StorageLoadMessageSystemAction =>
                    action.type === extra.actionTypes.storageLoad,
                (state, action) => {
                    const profile = action.payload.messageSystem;
                    if (!profile) return state;

                    const { config } = profile;
                    // Selectors run during hydration, before the service can verify the envelope.
                    if (config && !isUsableConfig(config)) {
                        return { ...state, ...profile, config: null, timestamp: 0 };
                    }

                    return { ...state, ...profile };
                },
            );
    },
);
