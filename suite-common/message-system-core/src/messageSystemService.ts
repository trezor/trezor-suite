import type { Message, MessageSystem } from '@suite-common/suite-types';
import { deepEqual } from '@trezor/utils';

import { compareConfigSequence } from './acquireConfig';
import { categorizeMessages } from './categorizeMessages';
import { getValidExperimentIds, getValidMessages } from './evaluateConditions';
import { assignExperiments } from './experiments';
import { getConfigCheckInterval, isConfigFetchDue } from './pollConfig';
import type {
    MessageContext,
    MessageIntent,
    MessageSeed,
    MessageSystemPlatform,
    MessageSystemState,
} from './types';

export const messageSystemInitialState: MessageSystemState = {
    config: null,
    currentSequence: 0,
    timestamp: 0,
    configSource: 'remote',
    validMessages: categorizeMessages([]),
    validExperiments: [],
    dismissedMessages: {},
    manuallyAddedMessageIds: {},
    manuallyAddedExperimentIds: {},
};

// Older profiles persisted an unsigned, edited payload. Import only explicit user additions.
export const getMessageSeed = (state: MessageSystemState): MessageSeed => ({
    configSource: state.configSource,
    currentSequence: state.currentSequence,
    signedConfig: state.signedConfig,
    dismissedMessages: state.dismissedMessages,
    manualMessages:
        state.pendingAdditions?.manualMessages ??
        state.config?.actions.filter(
            ({ message }) => state.manuallyAddedMessageIds?.[message.id] === true,
        ),
    manualExperiments:
        state.pendingAdditions?.manualExperiments ??
        state.config?.experiments?.filter(
            ({ experiment }) => state.manuallyAddedExperimentIds?.[experiment.id] === true,
        ),
});

export const getActiveMessageIds = (
    messages: Message[],
    dismissedMessages: MessageSystemState['dismissedMessages'],
) => {
    const activeMessageIds = categorizeMessages(
        messages.toSorted((a, b) => b.priority - a.priority),
    );
    for (const category of ['banner', 'context', 'modal', 'feature'] as const) {
        activeMessageIds[category] = activeMessageIds[category].filter(
            id => !dismissedMessages[id]?.[category],
        );
    }

    return activeMessageIds;
};

type Dependencies = {
    getPlatform: () => MessageSystemPlatform;
    now: () => number;
    isMobile: boolean;
    schedule: (check: () => Promise<void>, interval: number) => () => void;
    fetchRemote: () => Promise<string>;
    bundled: string;
    verify: (jws: string) => MessageSystem;
    save: (seed: MessageSeed) => void;
};

export const createMessageSystemService = ({
    now,
    getPlatform,
    isMobile,
    schedule,
    fetchRemote,
    bundled,
    verify,
    save,
}: Dependencies) => {
    let state = messageSystemInitialState;
    let context: MessageContext | undefined;
    let listener: ((snapshot: MessageSystemState) => void) | undefined;
    let cancel: (() => void) | undefined;
    let pending: Promise<void> | undefined;
    let generation = 0;
    let manualMessages: MessageSystem['actions'] = [];
    let manualExperiments: NonNullable<MessageSystem['experiments']> = [];

    const publish = (changed = true) => {
        const params = {
            settings: { tor: false, enabledNetworks: [] },
            countryCode: null,
            ...context,
            getPlatform,
            now: now(),
            hasContext: context !== undefined,
        };
        const messages = getValidMessages(state.config, params);
        const validMessages = categorizeMessages(messages);
        const activeMessageIds = getActiveMessageIds(messages, state.dismissedMessages);
        const validExperiments = getValidExperimentIds(state.config, params);
        const { assignments, telemetryVariants } = assignExperiments({
            experiments: state.config?.experiments,
            validExperiments,
            inclusions: context?.inclusions,
            overrides: state.experimentInclusionOverrides,
        });
        const result = {
            validMessages,
            validExperiments,
            activeMessageIds,
            inclusions: context?.inclusions,
            assignments,
            telemetryVariants,
        };
        if (
            !changed &&
            deepEqual(result, {
                validMessages: state.validMessages,
                validExperiments: state.validExperiments,
                activeMessageIds: state.activeMessageIds,
                inclusions: state.inclusions,
                assignments: state.assignments,
                telemetryVariants: state.telemetryVariants,
            })
        )
            return;

        // During an offline upgrade the bundled file may be older than the legacy floor.
        // Keep explicit additions until a signed base is available to merge them into.
        const pendingAdditions =
            !state.config && (manualMessages.length || manualExperiments.length)
                ? { manualMessages, manualExperiments }
                : undefined;
        state = { ...state, ...result, pendingAdditions };
        listener?.(state);
    };

    const persist = () => {
        const { currentSequence, configSource, signedConfig } = state;
        save({ currentSequence, configSource, signedConfig });
    };

    const apply = (config: MessageSystem, signedConfig: string, timestamp: number) => {
        const comparison = compareConfigSequence(state.currentSequence, config.sequence);
        if (comparison === 'older' && state.configSource !== 'local') {
            state = { ...state, timestamp: 0 };

            return;
        }
        if (
            comparison === 'same' &&
            state.config &&
            (state.configSource === 'remote' || state.signedConfig === signedConfig)
        ) {
            state = { ...state, timestamp };

            return;
        }
        state = {
            ...state,
            config: {
                ...config,
                actions: [...manualMessages, ...config.actions],
                experiments: [...manualExperiments, ...(config.experiments ?? [])],
            },
            signedConfig,
            currentSequence: config.sequence,
            timestamp,
        };
    };

    const refresh = async (epoch: number) => {
        const local = state.configSource === 'local';
        const remote = local ? undefined : await fetchRemote().catch(() => undefined);
        if (epoch !== generation) return;
        const previous = state;
        const jws = remote ?? bundled;
        try {
            apply(verify(jws), jws, remote === undefined ? 0 : now());
        } catch {
            state = { ...state, timestamp: 0 };
        }
        if (previous.signedConfig !== state.signedConfig) persist();
        publish(
            !previous.activeMessageIds ||
                previous.config !== state.config ||
                Boolean(previous.timestamp) !== Boolean(state.timestamp),
        );
    };

    const check = (): Promise<void> => {
        if (pending) return pending;
        if (
            !cancel ||
            !isConfigFetchDue({
                now: now(),
                isMobile,
                isLocalConfig: state.configSource === 'local',
                lastFetchTimestamp: state.timestamp,
            })
        ) {
            publish(false);

            return Promise.resolve();
        }
        const epoch = generation;
        pending = refresh(epoch).finally(() => {
            if (generation === epoch) pending = undefined;
        });

        return pending;
    };
    const reset = () => {
        generation++;
        cancel?.();
        cancel = undefined;
        pending = undefined;
        state = messageSystemInitialState;
        manualMessages = [];
        manualExperiments = [];
    };
    const indexManualItems = () => {
        state = {
            ...state,
            manuallyAddedMessageIds: Object.fromEntries(
                manualMessages.map(({ message }) => [message.id, true] as const),
            ),
            manuallyAddedExperimentIds: Object.fromEntries(
                manualExperiments.map(({ experiment }) => [experiment.id, true] as const),
            ),
        };
    };
    const start = async (seed: MessageSeed) => {
        if (cancel) return pending;
        manualMessages = seed.manualMessages ?? [];
        manualExperiments = seed.manualExperiments ?? [];
        state = {
            ...state,
            configSource: seed.configSource ?? 'remote',
            currentSequence: seed.currentSequence ?? 0,
            dismissedMessages: seed.dismissedMessages ?? {},
        };
        indexManualItems();
        if (seed.signedConfig && state.configSource === 'remote') {
            try {
                apply(verify(seed.signedConfig), seed.signedConfig, 0);
            } catch {
                /* A stale or damaged cache must not prevent a fresh download. */
            }
        }
        cancel = schedule(check, getConfigCheckInterval(isMobile));
        persist();
        if (state.config) publish();
        await check();
    };
    // On desktop the signed cache is available before IndexedDB. Merge user additions once
    // when the first client attaches, even if a background download already won the race.
    const restorePreferences = (seed: MessageSeed) => {
        manualMessages = seed.manualMessages ?? [];
        manualExperiments = seed.manualExperiments ?? [];
        const { config } = state;
        state = {
            ...state,
            dismissedMessages: seed.dismissedMessages ?? {},
            config: config && {
                ...config,
                actions: [...manualMessages, ...config.actions],
                experiments: [...manualExperiments, ...(config.experiments ?? [])],
            },
        };
        indexManualItems();
        publish();
    };

    const intent = (command: MessageIntent) => {
        if (!cancel) return;
        const { kind, payload } = command;
        const { config } = state;
        switch (kind) {
            case 'setConfigSource':
                reset();
                void start({ configSource: payload });

                return;
            case 'dismissMessage': {
                const { id, category } = payload;
                state = {
                    ...state,
                    dismissedMessages: {
                        ...state.dismissedMessages,
                        [id]: {
                            banner: false,
                            context: false,
                            modal: false,
                            feature: false,
                            ...state.dismissedMessages[id],
                            [category]: true,
                        },
                    },
                };
                break;
            }
            case 'setExperimentInclusionOverride':
                state = {
                    ...state,
                    experimentInclusionOverrides: {
                        ...state.experimentInclusionOverrides,
                        [payload.id]: payload.inclusion,
                    },
                };
                break;
            case 'clearExperimentInclusionOverride': {
                const overrides = { ...state.experimentInclusionOverrides };
                delete overrides[payload];
                state = {
                    ...state,
                    experimentInclusionOverrides: Object.keys(overrides).length
                        ? overrides
                        : undefined,
                };
                break;
            }
            case 'addMessage':
                if (!config) return;
                manualMessages = [payload, ...manualMessages];
                state = { ...state, config: { ...config, actions: [payload, ...config.actions] } };
                break;
            case 'removeMessage':
                if (!config) return;
                manualMessages = manualMessages.filter(item => item.message.id !== payload);
                state = {
                    ...state,
                    config: {
                        ...config,
                        actions: config.actions.filter(item => item.message.id !== payload),
                    },
                };
                break;
            case 'addExperiment':
                if (!config) return;
                manualExperiments = [payload, ...manualExperiments];
                state = {
                    ...state,
                    config: { ...config, experiments: [payload, ...(config.experiments ?? [])] },
                };
                break;
            case 'removeExperiment':
                if (!config) return;
                manualExperiments = manualExperiments.filter(
                    item => item.experiment.id !== payload,
                );
                state = {
                    ...state,
                    config: {
                        ...config,
                        experiments: config.experiments?.filter(
                            item => item.experiment.id !== payload,
                        ),
                    },
                };
                break;
        }
        indexManualItems();
        publish();
    };
    const detach = () => {
        context = undefined;
        listener = undefined;
        publish();
    };

    return {
        start,
        restorePreferences,
        check,
        intent,
        snapshot: () => state,
        context: (value: MessageContext) => {
            context = value;
            if (cancel) publish(false);
        },
        subscribe: (receive: (snapshot: MessageSystemState) => void) => {
            listener = receive;
        },
        detach,
        reset: () => {
            reset();
            detach();
        },
    };
};
