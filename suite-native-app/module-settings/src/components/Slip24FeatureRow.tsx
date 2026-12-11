import { useSelector } from 'react-redux';

import {
    Feature,
    type MessageSystemRootState,
    selectIsFeatureEnabled,
} from '@suite-common/message-system';
import { useAlert } from '@suite-native/alerts';
import { Translation } from '@suite-native/intl';

import { ExperimentalFeatureRow } from './ExperimentalFeatureRow';

export const Slip24FeatureRow = () => {
    const { showAlert } = useAlert();
    const isSlip24EnabledByMessageSystem = useSelector((state: MessageSystemRootState) =>
        selectIsFeatureEnabled(state, Feature.trading.slip24, true),
    );

    const showUnavailableAlert = () => {
        showAlert({
            title: <Translation id="moduleSettings.experimental.slip24.unavailableAlert.title" />,
            primaryButtonTitle: <Translation id="generic.buttons.gotIt" />,
        });
    };

    return (
        <ExperimentalFeatureRow
            feature="slip24"
            isDisabled={!isSlip24EnabledByMessageSystem}
            onDisabledPress={showUnavailableAlert}
        />
    );
};
