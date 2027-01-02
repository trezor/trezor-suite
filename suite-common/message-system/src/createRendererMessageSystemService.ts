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

const readSequence = (value: number | undefined) =>
    value !== undefined && Number.isSafeInteger(value) && value >= 0 ? value : 0;

const getSeed = (state: MessageSystemState): Seed => ({
    currentSequence: Math.max(
        readSequence(state.currentSequence),
        readSequence(state.config?.sequence),
    ),
    signedConfig: typeof state.signedConfig === 'string' ? state.signedConfig : undefined,
    configSource: state.configSource === 'local' ? 'local' : 'remote',
    dismissedMessages: Object.fromEntries(
        Object.entries(state.dismissedMessages ?? {})
            .filter(([, value]) => value && typeof value === 'object' && !Array.isArray(value))
            .map(
                ([id, value]) =>
                    [
                        id,
                        {
                            banner: value.banner === true,
                            modal: value.modal === true,
                            context: value.context === true,
                            feature: value.feature === true,
                        },
                    ] as const,
            ),
    ),
});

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
        start: async (persisted, listener) => {
            // The debug control reinitializes synchronously, before the intent can round-trip.
            const initial = pendingSource
                ? { ...messageSystemInitialState, configSource: pendingSource }
                : persisted;
            pendingSource = undefined;
            const epoch = ++generation;
            publish = listener;
            const seed = getSeed(initial);
            legacy =
                initial.config?.sequence === seed.currentSequence
                    ? { ...initial, ...seed }
                    : undefined;
            projectLegacy();
            if (context) deps.client.context(context);

            try {
                await deps.client.connect(seed, snapshot => {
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
                });
            } catch (error) {
                // A failed connection must not disable the locally projected restrictions.
                if (epoch === generation && !legacy) throw error;
            }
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
