import type { Action, Category, Experiments, MessageSystem } from '@suite-common/suite-types';

import { categorizeMessages } from './categorizeMessages';
import type { ValidMessages } from './types';

export type MessageState = { [key in Category]: boolean };
export type MessageSystemConfigSource = 'remote' | 'local';

export type MessageSystemState = {
    config: MessageSystem | null;
    signedConfig?: string;
    currentSequence: number;
    timestamp: number;
    validMessages: ValidMessages;
    dismissedMessages: Record<string, MessageState>;
    validExperiments: string[];
    configSource: MessageSystemConfigSource;
    manuallyAddedMessageIds: Record<string, true>;
    manuallyAddedExperimentIds: Record<string, true>;
    experimentInclusionOverrides?: Record<string, number>;
};

export const messageSystemInitialState: MessageSystemState = {
    config: null,
    currentSequence: 0,
    timestamp: 0,
    validMessages: categorizeMessages([]),
    dismissedMessages: {},
    validExperiments: [],
    configSource: 'remote',
    manuallyAddedMessageIds: {},
    manuallyAddedExperimentIds: {},
};

export type VerifiedConfig = {
    config: MessageSystem;
    signedConfig: string;
    timestamp: number;
};

export const applyVerifiedConfig = (
    state: MessageSystemState,
    update: VerifiedConfig,
): MessageSystemState => {
    const { config } = update;
    const actions =
        state.config?.actions?.filter(
            ({ message }) => state.manuallyAddedMessageIds?.[message.id] === true,
        ) ?? [];
    const experiments =
        state.config?.experiments?.filter(
            ({ experiment }) => state.manuallyAddedExperimentIds?.[experiment.id] === true,
        ) ?? [];

    return {
        ...state,
        ...update,
        currentSequence: config.sequence,
        manuallyAddedMessageIds: Object.fromEntries(
            actions.map(({ message }) => [message.id, true] as const),
        ),
        manuallyAddedExperimentIds: Object.fromEntries(
            experiments.map(({ experiment }) => [experiment.id, true] as const),
        ),
        config: {
            ...config,
            actions: [...actions, ...(config.actions ?? [])],
            experiments: [...experiments, ...(config.experiments ?? [])],
        },
    };
};

export type MessageIntent =
    | { kind: 'dismissMessage'; payload: { id: string; category: Category } }
    | { kind: 'setConfigSource'; payload: MessageSystemConfigSource }
    | { kind: 'addMessage'; payload: Action }
    | { kind: 'removeMessage'; payload: string }
    | { kind: 'addExperiment'; payload: Experiments }
    | { kind: 'removeExperiment'; payload: string }
    | { kind: 'setExperimentInclusionOverride'; payload: { id: string; inclusion: number } }
    | { kind: 'clearExperimentInclusionOverride'; payload: string };

export const applyMessageIntent = (
    state: MessageSystemState,
    intent: MessageIntent,
): MessageSystemState => {
    const { config } = state;
    const { kind, payload } = intent;
    switch (kind) {
        case 'setConfigSource':
            return { ...messageSystemInitialState, configSource: payload };
        case 'dismissMessage': {
            const { id, category } = payload;
            const previous = state.dismissedMessages[id] ?? {
                banner: false,
                context: false,
                modal: false,
                feature: false,
            };

            return {
                ...state,
                dismissedMessages: {
                    ...state.dismissedMessages,
                    [id]: { ...previous, [category]: true },
                },
            };
        }
        case 'addMessage':
            if (!config) return state;

            return {
                ...state,
                config: { ...config, actions: [payload, ...config.actions] },
                manuallyAddedMessageIds: {
                    ...state.manuallyAddedMessageIds,
                    [payload.message.id]: true,
                },
            };
        case 'removeMessage': {
            if (!config) return state;
            const ids = { ...state.manuallyAddedMessageIds };
            delete ids[payload];

            return {
                ...state,
                config: {
                    ...config,
                    actions: config.actions.filter(({ message }) => message.id !== payload),
                },
                manuallyAddedMessageIds: ids,
            };
        }
        case 'addExperiment':
            if (!config) return state;

            return {
                ...state,
                config: { ...config, experiments: [payload, ...(config.experiments ?? [])] },
                manuallyAddedExperimentIds: {
                    ...state.manuallyAddedExperimentIds,
                    [payload.experiment.id]: true,
                },
            };
        case 'removeExperiment': {
            if (!config) return state;
            const ids = { ...state.manuallyAddedExperimentIds };
            delete ids[payload];

            return {
                ...state,
                config: {
                    ...config,
                    experiments: config.experiments?.filter(
                        ({ experiment }) => experiment.id !== payload,
                    ),
                },
                manuallyAddedExperimentIds: ids,
            };
        }
        case 'setExperimentInclusionOverride':
            return {
                ...state,
                experimentInclusionOverrides: {
                    ...state.experimentInclusionOverrides,
                    [payload.id]: payload.inclusion,
                },
            };
        case 'clearExperimentInclusionOverride': {
            const overrides = { ...state.experimentInclusionOverrides };
            delete overrides[payload];

            return {
                ...state,
                experimentInclusionOverrides: Object.keys(overrides).length ? overrides : undefined,
            };
        }
    }
};

export type MessageCache = Pick<MessageSystemState, 'currentSequence' | 'signedConfig'>;

// A sequence survives even when the envelope is missing, obsolete or signed with another key.
export const restoreVerifiedProfile = (
    caches: MessageCache[],
    verify: (jws: string) => MessageSystem,
): MessageSystemState => {
    let state = {
        ...messageSystemInitialState,
        currentSequence: Math.max(0, ...caches.map(cache => cache.currentSequence)),
    };
    for (const { signedConfig } of caches) {
        if (!signedConfig) continue;
        try {
            const config = verify(signedConfig);
            if (config.sequence >= state.currentSequence) {
                state = applyVerifiedConfig(state, { config, signedConfig, timestamp: 0 });
            }
        } catch {
            // Another cache may still satisfy the floor.
        }
    }

    return state;
};
