import type { MessageSystem } from '@suite-common/suite-types';

import { compareConfigSequence } from './acquireConfig';
import { categorizeMessages } from './categorizeMessages';
import { getValidExperimentIds, getValidMessages } from './evaluateConditions';
import {
    type MessageIntent,
    type MessageSystemState,
    applyMessageIntent,
    applyVerifiedConfig,
    messageSystemInitialState,
    restoreVerifiedProfile,
} from './messageState';
import { getConfigCheckInterval, isConfigFetchDue } from './pollConfig';
import type { MessageContext, MessageSystemPlatform } from './types';

export type MessageSystemServiceDeps = {
    now: () => number;
    getPlatform: () => MessageSystemPlatform;
    isMobile: boolean;
    schedule: (check: () => Promise<void>, interval: number) => () => void;
    fetchRemote: () => Promise<string>;
    bundled: string;
    verify: (jws: string) => MessageSystem;
};

type Publish = (snapshot: MessageSystemState) => void;

/** @serviceContract */
export type MessageSystemService = {
    start: (initial: MessageSystemState, publish: Publish) => Promise<void>;
    check: () => Promise<void>;
    setContext: (context: MessageContext | undefined) => void;
    send: (intent: MessageIntent) => void;
    reset: () => void;
};

export type MessageSystemServiceDep = { messageSystemService: MessageSystemService };

export const createMessageSystemService = (
    deps: MessageSystemServiceDeps,
): MessageSystemService => {
    let state = messageSystemInitialState;
    let context: MessageContext | undefined;
    let publish: Publish | undefined;
    let stop: (() => void) | undefined;
    let active = false;
    let generation = 0;
    let pending: Promise<void> | undefined;
    let inFlight: Promise<string> | undefined;

    const evaluate = () => {
        if (!publish) return;

        const params = { context, platform: deps.getPlatform(), now: deps.now() };
        state = {
            ...state,
            validMessages: categorizeMessages(getValidMessages(state.config, params)),
            validExperiments: getValidExperimentIds(state.config, params),
        };
        publish(state);
    };

    const refresh = async (epoch: number) => {
        const local = state.configSource === 'local';
        let remote: string | undefined;
        if (!local) {
            // A reset invalidates the response but cannot cancel the underlying request.
            if (inFlight) await inFlight.catch(() => undefined);
            if (epoch !== generation) return;

            try {
                inFlight = deps.fetchRemote();
                remote = await inFlight;
            } catch {
                // Only a transport failure permits trying the bundled config.
            } finally {
                inFlight = undefined;
            }
        }
        if (epoch !== generation) return;

        const signedConfig = remote ?? deps.bundled;
        const timestamp = remote === undefined ? 0 : deps.now();
        let config: MessageSystem;
        try {
            config = deps.verify(signedConfig);
        } catch {
            state = { ...state, timestamp: 0 };
            publish?.(state);

            return;
        }

        const comparison = compareConfigSequence(state.currentSequence, config.sequence);
        if (local || comparison === 'newer' || (comparison === 'same' && !state.config)) {
            state = applyVerifiedConfig(state, { config, signedConfig, timestamp });
            evaluate();

            return;
        }

        state =
            comparison === 'same'
                ? { ...state, signedConfig, timestamp }
                : { ...state, timestamp: 0 };
        publish?.(state);
    };

    const check = () => {
        if (!active) return Promise.resolve();
        // A timer or wake can cross a duration boundary even when the config is still fresh.
        if (state.config) evaluate();
        if (pending) return pending;
        if (
            !isConfigFetchDue({
                now: deps.now(),
                isLocalConfig: state.configSource === 'local',
                lastFetchTimestamp: state.timestamp,
                isMobile: deps.isMobile,
            })
        )
            return Promise.resolve();

        const epoch = generation;
        pending = refresh(epoch).finally(() => {
            if (epoch === generation) pending = undefined;
        });

        return pending;
    };

    const stopPolling = () => {
        active = false;
        generation++;
        stop?.();
        stop = undefined;
        pending = undefined;
    };

    return {
        start: async (initial, listener) => {
            stopPolling();
            state = initial;
            if (
                (initial.config && !Array.isArray(initial.config.actions)) ||
                (!initial.config && (initial.currentSequence > 0 || initial.signedConfig))
            ) {
                const restored = restoreVerifiedProfile([initial], deps.verify);
                state = {
                    ...restored,
                    configSource: initial.configSource,
                    dismissedMessages: initial.dismissedMessages,
                    experimentInclusionOverrides: initial.experimentInclusionOverrides,
                };
            }
            publish = listener;
            const epoch = generation;
            active = true;

            await check();
            if (epoch === generation) {
                stop = deps.schedule(check, getConfigCheckInterval(deps.isMobile));
            }
        },
        check,
        setContext: next => {
            context = next;
            evaluate();
        },
        send: intent => {
            if (intent.kind === 'setConfigSource') stopPolling();
            const previous = state;
            state = applyMessageIntent(state, intent);
            if (previous.config !== state.config) evaluate();
            else if (previous !== state) publish?.(state);
        },
        reset: () => {
            stopPolling();
            publish = undefined;
            state = messageSystemInitialState;
            context = undefined;
        },
    };
};
