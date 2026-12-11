import { useSelector } from 'react-redux';

import { selectIsSlip24EnabledByMessageSystem } from '@suite-common/trading';
import { useAlert } from '@suite-native/alerts';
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
};

export const ExperimentalFeatureRow = ({ feature }: ExperimentalFeatureRowProps) => {
    const { analytics, dispatch } = useServices(injectNativeAnalytics, injectDispatch);
    const { showAlert } = useAlert();
    const isFeatureEnabled = useSelector((state: SettingsSliceRootState) =>
        selectIsExperimentalFeatureEnabled(state, feature),
    );
    const isSlip24EnabledByMessageSystem = useSelector(selectIsSlip24EnabledByMessageSystem);
    const isUnavailable = feature === 'slip24' && !isSlip24EnabledByMessageSystem;

    const config = EXPERIMENTAL_FEATURES[feature];

    if (!config) {
        return null;
    }

    const handleToggle = (value: boolean) => {
        if (isUnavailable) {
            showAlert({
                title: (
                    <Translation id="moduleSettings.experimental.slip24.unavailableAlert.title" />
                ),
                primaryButtonTitle: <Translation id="generic.buttons.gotIt" />,
            });

            return;
        }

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
            isChecked={!isUnavailable && isFeatureEnabled}
            isDisabled={isUnavailable}
            onChange={handleToggle}
            text={<Translation id={config.titleKey} />}
            description={<Translation id={config.descriptionKey} />}
            accessibilityLabel={`${feature} toggle`}
            testID={`settings/experimental-${feature}-touchable-row`}
        />
    );
};
