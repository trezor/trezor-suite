import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    type FeatureFeedbackRootState,
    selectPendingFeedbackFeatures,
} from '@suite-common/feedback';
import { selectShouldDisplayOutOfQuotaAlert } from '@suite-common/suite-sync-quota-manager';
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

export const HomescreenAlerts = () => {
    const shouldDisplayOutOfQuotaAlert = useSelector(selectShouldDisplayOutOfQuotaAlert);
    // Read once, so that the alerts and the wallet the Suite Sync alert acts on are one device.
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const shouldDisplaySuiteSyncAlert = useSelector((state: HomeScreenRootState) =>
        selectShouldDisplaySuiteSyncAlert(state, selectedDeviceKey),
    );
    const shouldDisplaySuiteSyncFirmwareUpdateAlert = useSelector((state: HomeScreenRootState) =>
        selectShouldDisplaySuiteSyncFirmwareUpdateAlert(state, selectedDeviceKey),
    );
    const shouldDisplayFirmwareUpdateAlert = useSelector((state: HomeScreenRootState) =>
        selectShouldDisplayUpgradeFirmwareAlert(state, selectedDeviceKey),
    );

    const pendingFeatureForFeedback = useSelector(
        (state: FeatureFeedbackRootState<ExperimentalFeature>) =>
            selectPendingFeedbackFeatures(state).find(feature =>
                Object.hasOwn(FEEDBACK_FEATURE_CONFIGS, feature),
            ) ?? null,
    );

    if (shouldDisplaySuiteSyncAlert) {
        return <SuiteSyncKeysAlert deviceKey={selectedDeviceKey} />;
    }

    if (shouldDisplaySuiteSyncFirmwareUpdateAlert) {
        return <SuiteSyncFirmwareUpdateAlert deviceKey={selectedDeviceKey} />;
    }

    if (shouldDisplayFirmwareUpdateAlert) {
        return <FirmwareUpdateAlert />;
    }

    if (shouldDisplayOutOfQuotaAlert) {
        return <OutOfQuotaAlert />;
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
