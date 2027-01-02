import { useSelector } from 'react-redux';

import {
    selectAreWatchOnlyAccountsEnabled,
    setAreWatchOnlyAccountsEnabled,
} from '@suite-common/wallet-core';
import { TouchableSwitchRow } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

export const ToggleWatchOnlyAccountsCard = () => {
    const { dispatch } = useServices(injectDispatch);
    const areWatchOnlyAccountsEnabled = useSelector(selectAreWatchOnlyAccountsEnabled);

    return (
        <TouchableSwitchRow
            icon="eye"
            isChecked={areWatchOnlyAccountsEnabled}
            onChange={value => dispatch(setAreWatchOnlyAccountsEnabled(value))}
            text={<Translation id="moduleSettings.advanced.watchOnlyAccounts.title" />}
            description={<Translation id="moduleSettings.advanced.watchOnlyAccounts.description" />}
            accessibilityLabel="Watch-only accounts toggle"
            testID="settings/watch-only-accounts-touchable-row"
        />
    );
};
