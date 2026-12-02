import { type AnalyticsRootState, selectAnalyticsInstanceId } from '@suite-common/analytics-redux';
import { type Category, type Message, type TradingType } from '@suite-common/suite-types';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';

import { getActiveExperimentGroup, getPinnedExperimentGroup } from './experimentUtils';
import { isYieldFeatureApplicableForVault } from './featureFlagUtils';
import { EXPERIMENT_MAP } from './messageSystemConstants';
import {
    type ContextDomain,
    type ExperimentId,
    type ExperimentsItemType,
    Feature,
    type FeatureDomain,
    type MessageSystemRootState,
} from './messageSystemTypes';
import { resolveMessageContent } from './messageSystemUtils';

// Create app-specific selectors with correct types
const createMemoizedSelector = createWeakMapSelector.withTypes<MessageSystemRootState>();
const createAnalyticsMemoizedSelector = createWeakMapSelector.withTypes<
    MessageSystemRootState & AnalyticsRootState
>();

// Basic selectors don't need memoization
export const selectMessageSystem = (state: MessageSystemRootState) => state.messageSystem;

export const selectMessageSystemConfig = (state: MessageSystemRootState) =>
    state.messageSystem.config;

export const selectMessageSystemTimestamp = (state: MessageSystemRootState) =>
    state.messageSystem.timestamp;

export const selectMessageSystemCurrentSequence = (state: MessageSystemRootState) =>
    state.messageSystem.currentSequence;

export const selectMessageSystemConfigSource = (state: MessageSystemRootState) =>
    state.messageSystem.configSource;

const comparePriority = (a: Message, b: Message) => b.priority - a.priority;

const makeSelectActiveMessagesByCategory = (category: Category) =>
    createMemoizedSelector(
        [
            state => state.messageSystem.config,
            state => state.messageSystem.validMessages[category],
            state => state.messageSystem.dismissedMessages,
        ],
        (config, validMessages, dismissedMessages) => {
            const nonDismissedValidMessages = validMessages.filter(
                id => !dismissedMessages[id]?.[category],
            );

            const messages = config?.actions
                .filter(({ message }) => nonDismissedValidMessages.includes(message.id))
                .map(action => action.message);

            return returnStableArrayIfEmpty(messages?.sort(comparePriority));
        },
    );

export const selectActiveBannerMessages = makeSelectActiveMessagesByCategory('banner');
const selectActiveContextMessages = makeSelectActiveMessagesByCategory('context');
export const selectActiveFeatureMessages = makeSelectActiveMessagesByCategory('feature');

export const selectIsAnyBannerMessageActive = createMemoizedSelector(
    [selectActiveBannerMessages],
    activeBannerMessages => activeBannerMessages.length > 0,
);

export const selectBannerMessage = createMemoizedSelector(
    [selectActiveBannerMessages],
    activeBannerMessages => activeBannerMessages[0],
);

export const selectContextMessageContent = createMemoizedSelector(
    [
        selectActiveContextMessages,
        (_state, domain: ContextDomain | readonly ContextDomain[]) => domain,
        (_state, _domain, language: string) => language,
    ],
    (activeContextMessages, domain, language) => {
        const requestedDomains = [domain].flat();
        const message = activeContextMessages.find(({ context }) => {
            const messageDomains = [context?.domain].flat();

            return requestedDomains.some(requestedDomain =>
                messageDomains.includes(requestedDomain),
            );
        });
        if (!message) return undefined;

        return {
            ...message,
            content: resolveMessageContent(message.content, language),
            cta: message?.cta
                ? {
                      ...message.cta,
                      label: resolveMessageContent(message.cta.label, language),
                  }
                : undefined,
        };
    },
);

export const selectFeatureMessage = createMemoizedSelector(
    [selectActiveFeatureMessages, (_state, domain: FeatureDomain) => domain],
    (activeFeatureMessages, domain) =>
        activeFeatureMessages.find(message =>
            message.feature?.some(feature => feature.domain === domain),
        ),
);

const selectFeatureMessages = createMemoizedSelector(
    [selectActiveFeatureMessages, (_state, domain: FeatureDomain) => domain],
    (activeFeatureMessages, domain) =>
        activeFeatureMessages.filter(message =>
            message.feature?.some(feature => feature.domain === domain),
        ),
);

export const selectFeatureMessageContent = createMemoizedSelector(
    [
        selectFeatureMessage,
        (_state, domain: FeatureDomain) => domain,
        (_state, _domain, language: string) => language,
    ],
    (featureMessages, _domain, language) =>
        featureMessages ? resolveMessageContent(featureMessages.content, language) : undefined,
);

export const selectFeatureConfig = createMemoizedSelector(
    [selectFeatureMessage, (_state, domain: FeatureDomain) => domain],
    (featureMessages, domain) =>
        featureMessages?.feature?.find(feature => feature.domain === domain),
);

export const selectYieldFeatureMessage = createMemoizedSelector(
    [
        selectActiveFeatureMessages,
        (_state, domain: FeatureDomain) => domain,
        (_state, _domain, vaultContractAddress?: string | null) => vaultContractAddress,
    ],
    (activeFeatureMessages, domain, vaultContractAddress) =>
        activeFeatureMessages.find(message =>
            message.feature?.some(
                feature =>
                    feature.domain === domain &&
                    isYieldFeatureApplicableForVault({ feature, vaultContractAddress }),
            ),
        ),
);

const selectYieldFeatureConfig = createMemoizedSelector(
    [
        selectYieldFeatureMessage,
        (_state, domain: FeatureDomain) => domain,
        (_state, _domain, vaultContractAddress?: string | null) => vaultContractAddress,
    ],
    (featureMessages, domain, vaultContractAddress) =>
        featureMessages?.feature?.find(
            feature =>
                feature.domain === domain &&
                isYieldFeatureApplicableForVault({ feature, vaultContractAddress }),
        ),
);

export const selectYieldFeatureMessageContent = createMemoizedSelector(
    [
        selectYieldFeatureMessage,
        (_state, domain: FeatureDomain) => domain,
        (_state, _domain, vaultContractAddress: string | null | undefined) => vaultContractAddress,
        (_state, _domain, _vaultContractAddress, language: string) => language,
    ],
    (featureMessages, _domain, _vaultContractAddress, language) =>
        featureMessages ? resolveMessageContent(featureMessages.content, language) : undefined,
);

export const selectIsYieldFeatureDisabled = createMemoizedSelector(
    [selectYieldFeatureConfig],
    featureConfig => {
        const featureFlag = featureConfig?.flag;

        return featureFlag !== undefined ? !featureFlag : false;
    },
);

export const selectFeaturesConfig = createMemoizedSelector(
    [selectFeatureMessages, (_state, domain: FeatureDomain) => domain],
    (messages, domain) =>
        messages.filter(message => message?.feature?.find(feature => feature.domain === domain)),
);

// These don't need memoization as they're simple computations
export const selectIsFeatureEnabled = (
    state: MessageSystemRootState,
    domain: FeatureDomain,
    defaultValue?: boolean,
) => {
    const featureFlag = selectFeatureConfig(state, domain)?.flag;

    return featureFlag ?? defaultValue ?? true;
};

export const selectIsFeatureDisabled = (
    state: MessageSystemRootState,
    domain: FeatureDomain,
    defaultValue?: boolean,
) => {
    const featureFlag = selectFeatureConfig(state, domain)?.flag;

    return featureFlag !== undefined ? !featureFlag : (defaultValue ?? false);
};

type TradingFormType = Exclude<TradingType, 'concierge'>;

const TRADING_FORM_FEATURES = Object.values({
    exchange: Feature.trading.exchange,
    buy: Feature.trading.buy,
    sell: Feature.trading.sell,
} satisfies Record<TradingFormType, FeatureDomain>);

export const selectIsAllTradingDisabled = (state: MessageSystemRootState) =>
    TRADING_FORM_FEATURES.every(domain => selectIsFeatureDisabled(state, domain));

export const selectAllTradingDisabledMessageContent = (
    state: MessageSystemRootState,
    language: string,
) => {
    if (!selectIsAllTradingDisabled(state)) {
        return undefined;
    }

    const [firstMessage, ...otherMessages] = TRADING_FORM_FEATURES.map(domain =>
        selectFeatureMessage(state, domain),
    );

    if (!firstMessage || otherMessages.some(message => message?.id !== firstMessage.id)) {
        return undefined;
    }

    return resolveMessageContent(firstMessage.content, language);
};

export const selectActiveKillswitchMessage = createMemoizedSelector(
    [selectActiveFeatureMessages],
    messages =>
        messages.find(m => m.feature?.some(item => item.domain === 'killswitch' && item?.flag)),
);

export const selectAllManuallyAddedMessageIds = (state: MessageSystemRootState) =>
    state.messageSystem.manuallyAddedMessageIds;

export const selectAllManuallyAddedExperimentIds = (state: MessageSystemRootState) =>
    state.messageSystem.manuallyAddedExperimentIds;

const selectValidMessages = (state: MessageSystemRootState) => state.messageSystem.validMessages;
const selectValidExperiments = (state: MessageSystemRootState) =>
    state.messageSystem.validExperiments;

export const selectAllValidMessages = createMemoizedSelector(
    [selectValidMessages, selectMessageSystemConfig],
    (validMessages, config) => {
        const allValidMessages = [
            ...validMessages.banner,
            ...validMessages.feature,
            ...validMessages.modal,
            ...validMessages.context,
        ];

        return returnStableArrayIfEmpty(
            config?.actions.map(a => a.message).filter(m => allValidMessages.includes(m.id)),
        );
    },
);

export const selectAllValidExperiments = createMemoizedSelector(
    [selectMessageSystemConfig, selectValidExperiments],
    (config, validExperiments) => {
        if (!config?.experiments) return [];

        const experiments = config.experiments
            .filter(experiment => validExperiments.includes(experiment.experiment.id))
            .map(experiment => experiment.experiment);

        if (!experiments?.length) return [];

        return experiments;
    },
);

export const selectAllConfigExperiments = createMemoizedSelector(
    [selectMessageSystemConfig],
    config => returnStableArrayIfEmpty(config?.experiments),
);

export const selectAllValidConfigExperiments = createMemoizedSelector(
    [selectAllConfigExperiments, selectValidExperiments],
    (experiments, validExperiments) =>
        returnStableArrayIfEmpty(
            experiments.filter(({ experiment }) => validExperiments.includes(experiment.id)),
        ),
);

export const selectIsExperimentValid = createMemoizedSelector(
    [selectValidExperiments, (_state, experimentId: string) => experimentId],
    (validExperiments, experimentId) => validExperiments.includes(experimentId),
);

export const selectExperimentById = (id: ExperimentId) =>
    createMemoizedSelector([selectAllValidExperiments], allValidExperiments =>
        allValidExperiments.find(
            (experiment): experiment is ExperimentsItemType => experiment.id === id,
        ),
    );

export const selectAllExperimentVariantOverrides = (state: MessageSystemRootState) =>
    state.messageSystem.experimentVariantOverrides;

export const selectExperimentVariantOverrideById = (
    state: MessageSystemRootState,
    id: ExperimentId,
) => state.messageSystem.experimentVariantOverrides?.[id] ?? null;

export const selectActiveExperimentsWithVariants = createAnalyticsMemoizedSelector(
    [selectAnalyticsInstanceId, selectAllValidExperiments, selectAllExperimentVariantOverrides],
    (instanceId, experiments, variantOverrides) =>
        returnStableArrayIfEmpty(
            experiments.flatMap(experiment => {
                const id = experiment.id as ExperimentId;
                const name = EXPERIMENT_MAP[id];
                const typedExperiment = { ...experiment, id };
                const activeGroup =
                    getPinnedExperimentGroup({
                        experiment: typedExperiment,
                        variantOverride: variantOverrides?.[id],
                    }) ?? getActiveExperimentGroup({ instanceId, experiment: typedExperiment });

                return activeGroup ? [{ name, variant: activeGroup.variant }] : [];
            }),
        ),
);

export const selectAllExperimentInclusionOverrides = (state: MessageSystemRootState) =>
    state.messageSystem.experimentInclusionOverrides;

export const selectExperimentInclusionOverrideById = (id: ExperimentId) =>
    createMemoizedSelector(
        [selectAllExperimentInclusionOverrides],
        inclusionOverrides => inclusionOverrides?.[id] ?? null,
    );
