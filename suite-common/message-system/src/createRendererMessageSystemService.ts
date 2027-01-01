import {
    type MessageCache,
    type MessageContext,
    type MessageIntent,
    type MessageSystemState,
    type MessageSystemService as RendererMessageSystemService,
    categorizeMessages,
    getValidExperimentIds,
    getValidMessages,
    messageSystemInitialState,
} from '@suite-common/message-system-core';

import { getMessageSystemPlatform } from './getMessageSystemPlatform';

type Seed = MessageCache & Pick<MessageSystemState, 'configSource' | 'dismissedMessages'>;
type Publish = (state: MessageSystemState) => void;

export type RendererMessageSystemServiceDeps = {
    client: {
        connect: (seed: Seed, publish: Publish) => Promise<void>;
        context: (context: MessageContext) => void;
        intent: (intent: MessageIntent) => void;
    };
    reset: () => void;
};

export const createRendererMessageSystemService = (
    deps: RendererMessageSystemServiceDeps,
): RendererMessageSystemService => {
    let generation = 0;
    let context: MessageContext | undefined;
    let legacy: MessageSystemState | undefined;
    let publish: Publish | undefined;
    let pendingSource: MessageSystemState['configSource'] | undefined;

    const projectLegacy = () => {
        if (!legacy) return;
        const params = { context, platform: getMessageSystemPlatform(), now: Date.now() };
        publish?.({
            ...legacy,
            validMessages: categorizeMessages(getValidMessages(legacy.config, params)),
            validExperiments: getValidExperimentIds(legacy.config, params),
        });
    };

    return {
        start: (persisted, listener) => {
            // The debug control reinitializes synchronously, before the intent can round-trip.
            const initial = pendingSource
                ? { ...messageSystemInitialState, configSource: pendingSource }
                : persisted;
            pendingSource = undefined;
            const epoch = ++generation;
            publish = listener;
            const { signedConfig, configSource, dismissedMessages, config } = initial;
            const currentSequence = Math.max(initial.currentSequence, config?.sequence ?? 0);
            legacy =
                Array.isArray(config?.actions) && config.sequence === currentSequence
                    ? { ...initial, currentSequence }
                    : undefined;
            if (context) deps.client.context(context);

            return deps.client.connect(
                { currentSequence, signedConfig, configSource, dismissedMessages },
                snapshot => {
                    if (epoch !== generation) return;
                    // Old IDB profiles can predate signed persistence. Their rules stay local until main catches up.
                    if (
                        legacy &&
                        (!snapshot.config || snapshot.currentSequence < legacy.currentSequence)
                    ) {
                        legacy = { ...legacy, dismissedMessages: snapshot.dismissedMessages };
                        projectLegacy();

                        return;
                    }
                    legacy = undefined;
                    listener(snapshot);
                },
            );
        },
        check: () => Promise.resolve(),
        setContext: next => {
            context = next;
            if (publish && next) deps.client.context(next);
            projectLegacy();
        },
        send: intent => {
            if (intent.kind === 'setConfigSource') {
                pendingSource = intent.payload;
                legacy = undefined;
            }
            deps.client.intent(intent);
        },
        reset: () => {
            generation++;
            legacy = undefined;
            pendingSource = undefined;
            context = undefined;
            publish?.(messageSystemInitialState);
            publish = undefined;
            deps.reset();
        },
    };
};
