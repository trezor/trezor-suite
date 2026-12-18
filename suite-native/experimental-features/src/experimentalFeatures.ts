import { type IconName } from '@suite-native/icons';
import { type TxKeyPath } from '@suite-native/intl';
import { type ExperimentalFeature, type FeedbackFeatureName } from '@suite-native/settings';

export type ExperimentalFeatureConfig = {
    icon: IconName;
    titleKey: TxKeyPath;
    descriptionKey: TxKeyPath;
};

export const EXPERIMENTAL_FEATURES: Partial<
    Record<ExperimentalFeature, ExperimentalFeatureConfig>
> = {
    slip24: {
        icon: 'signature',
        titleKey: 'moduleSettings.experimental.slip24.title',
        descriptionKey: 'moduleSettings.experimental.slip24.description',
    },
};

/** Titles for post-usage feedback (e.g. after Suite Sync labeling actions). */
export const FEEDBACK_FEATURE_CONFIGS: Record<FeedbackFeatureName, { titleKey: TxKeyPath }> = {
    'suite-sync': {
        titleKey: 'moduleSettings.items.features.suiteSync.title',
    },
    slip24: {
        titleKey: 'moduleSettings.experimental.slip24.title',
    },
};
