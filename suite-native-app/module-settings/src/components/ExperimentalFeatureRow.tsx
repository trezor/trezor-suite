import { useSelector } from 'react-redux';

import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { TouchableSwitchRow } from '@suite-native/atoms';
import { EXPERIMENTAL_FEATURES } from '@suite-native/experimental-features';
import { feedbackRequested } from '@suite-native/feature-feedback';
import { Translation } from '@suite-native/intl';
import {
    type ExperimentalFeature,
    type SettingsSliceRootState,
    selectIsExperimentalFeatureEnabled,
    toggleExperimentalFeature,
} from '@suite-native/settings';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type ExperimentalFeatureRowProps = {
    feature: ExperimentalFeature;
    isDisabled?: boolean;
    onDisabledPress?: () => void;
};

export const ExperimentalFeatureRow = ({
    feature,
    isDisabled = false,
    onDisabledPress,
}: ExperimentalFeatureRowProps) => {
    const { analytics, dispatch } = useServices(injectNativeAnalytics, injectDispatch);
    const isFeatureEnabled = useSelector((state: SettingsSliceRootState) =>
        selectIsExperimentalFeatureEnabled(state, feature),
    );

    const config = EXPERIMENTAL_FEATURES[feature];

    if (!config) {
        return null;
    }

    const handleToggle = (value: boolean) => {
        dispatch(toggleExperimentalFeature(feature));

        if (!value) {
            dispatch(feedbackRequested({ feature, isFeatureBeingDisabled: true }));
        }

        analytics.report({
            type: events.settingsToggleExperimentalFeatureEvent.name,
            payload: { feature, value },
        });
    };

    return (
        <TouchableSwitchRow
            icon={config.icon}
            isChecked={!isDisabled && isFeatureEnabled}
            isDisabled={isDisabled}
            onChange={handleToggle}
            onDisabledPress={onDisabledPress}
            text={<Translation id={config.titleKey} />}
            description={<Translation id={config.descriptionKey} />}
            accessibilityLabel={`${feature} toggle`}
            testID={`settings/experimental-${feature}-touchable-row`}
        />
    );
};
