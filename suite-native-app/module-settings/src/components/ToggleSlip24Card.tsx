import { useSelector } from 'react-redux';

import { selectIsSlip24Active, selectIsSlip24EnabledByMessageSystem } from '@suite-common/trading';
import { setSlip24SettingEnabled } from '@suite-common/wallet-core';
import { useAlert } from '@suite-native/alerts';
import { TouchableSwitchRow } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

export const ToggleSlip24Card = () => {
    const { dispatch } = useServices(injectDispatch);
    const { showAlert } = useAlert();
    const isSlip24EnabledByMessageSystem = useSelector(selectIsSlip24EnabledByMessageSystem);
    const isSlip24Active = useSelector(selectIsSlip24Active);

    const handleToggle = (value: boolean) => {
        if (!isSlip24EnabledByMessageSystem) {
            showAlert({
                title: <Translation id="moduleSettings.security.slip24.unavailableAlert.title" />,
                primaryButtonTitle: <Translation id="generic.buttons.gotIt" />,
            });

            return;
        }

        dispatch(setSlip24SettingEnabled(value));
    };

    return (
        <TouchableSwitchRow
            icon="signature"
            text={<Translation id="moduleSettings.security.slip24.title" />}
            accessibilityLabel="SLIP-24"
            description={<Translation id="moduleSettings.security.slip24.subtitle" />}
            isChecked={isSlip24Active}
            isDisabled={!isSlip24EnabledByMessageSystem}
            onChange={handleToggle}
            testID="@settings/slip24-toggle"
        />
    );
};
