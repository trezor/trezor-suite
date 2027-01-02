import { type PayloadAction, type UnknownAction } from '@reduxjs/toolkit';

import {
    type MessageSystemState,
    messageSystemInitialState,
} from '@suite-common/message-system-core';
import type { MessageSystem } from '@suite-common/suite-types';
import { type ActionTypesDep, createReducerWithExtraDeps } from '@trezor/redux-utils';

import { messageSystemActions } from './messageSystemActions';
import { hasValidCachedConditions } from './messageSystemValidation';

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

const readCachedConfig = (config: MessageSystem) => {
    if (
        !Array.isArray(config.actions) ||
        (config.experiments !== undefined && !Array.isArray(config.experiments))
    )
        return null;

    // Dropping only the invalid conditions could make a restricted rule unconditional.
    const actions = config.actions.filter(
        action =>
            typeof action?.message?.id === 'string' && hasValidCachedConditions(action.conditions),
    );
    const experiments = config.experiments?.filter(
        item =>
            typeof item?.experiment?.id === 'string' && hasValidCachedConditions(item.conditions),
    );
    if (
        actions.length === config.actions.length &&
        experiments?.length === config.experiments?.length
    )
        return config;
    if (!actions.length && !experiments?.length) return null;

    return { ...config, actions, experiments };
};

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

                    // Selectors run during hydration, before the service can verify the envelope.
                    if (profile.config) {
                        const config = readCachedConfig(profile.config);
                        if (config !== profile.config) {
                            return { ...state, ...profile, config, timestamp: 0 };
                        }
                    }

                    return { ...state, ...profile };
                },
            );
    },
);
