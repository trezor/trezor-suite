import { useSelector } from 'react-redux';

import {
    type FeatureFeedbackRootState,
    selectPendingFeedbackFeatures,
} from '@suite-common/feedback';
import { selectShouldDisplayOutOfQuotaAlert } from '@suite-common/suite-sync-quota-manager';
import { type DeviceKey } from '@suite-common/suite-types';
import { FEEDBACK_FEATURE_CONFIGS } from '@suite-native/experimental-features';
import { FeatureFeedbackAlert } from '@suite-native/feature-feedback';
import { type ExperimentalFeature } from '@suite-native/settings';

import { SuiteSyncKeysAlert } from './SuiteSyncKeysAlert';
import {
    type HomeScreenRootState,
    selectShouldDisplaySuiteSyncAlert,
    selectShouldDisplaySuiteSyncFirmwareUpdateAlert,
    selectShouldDisplayUpgradeFirmwareAlert,
} from '../homescreenSelectors';
import { FirmwareUpdateAlert } from './FirmwareUpdateAlert';
import { OutOfQuotaAlert } from './OutOfQuotaAlert';
import { SuiteSyncFirmwareUpdateAlert } from './SuiteSyncFirmwareUpdateAlert';

type HomescreenAlertsProps = {
    deviceKey: DeviceKey | undefined;
};

export const HomescreenAlerts = ({ deviceKey }: HomescreenAlertsProps) => {
    const shouldDisplayOutOfQuotaAlert = useSelector(selectShouldDisplayOutOfQuotaAlert);
    const shouldDisplaySuiteSyncAlert = useSelector((state: HomeScreenRootState) =>
        selectShouldDisplaySuiteSyncAlert(state, deviceKey),
    );
    const shouldDisplaySuiteSyncFirmwareUpdateAlert = useSelector((state: HomeScreenRootState) =>
        selectShouldDisplaySuiteSyncFirmwareUpdateAlert(state, deviceKey),
    );
    const shouldDisplayFirmwareUpdateAlert = useSelector((state: HomeScreenRootState) =>
        selectShouldDisplayUpgradeFirmwareAlert(state, deviceKey),
    );

    const pendingFeatureForFeedback = useSelector(
        (state: FeatureFeedbackRootState<ExperimentalFeature>) =>
            selectPendingFeedbackFeatures(state).find(feature =>
                Object.hasOwn(FEEDBACK_FEATURE_CONFIGS, feature),
            ) ?? null,
    );

    if (shouldDisplaySuiteSyncAlert) {
        return <SuiteSyncKeysAlert deviceKey={deviceKey} />;
    }

    if (shouldDisplaySuiteSyncFirmwareUpdateAlert) {
        return <SuiteSyncFirmwareUpdateAlert deviceKey={deviceKey} />;
    }

    if (shouldDisplayFirmwareUpdateAlert) {
        return <FirmwareUpdateAlert deviceKey={deviceKey} />;
    }

    if (shouldDisplayOutOfQuotaAlert) {
        return <OutOfQuotaAlert deviceKey={deviceKey} />;
    }

    if (pendingFeatureForFeedback) {
        const { titleKey } = FEEDBACK_FEATURE_CONFIGS[pendingFeatureForFeedback];

        return (
            <FeatureFeedbackAlert
                pendingFeature={pendingFeatureForFeedback}
                featureTitleKey={titleKey}
            />
        );
    }

    return null;
};
