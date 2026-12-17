import { useSelector } from 'react-redux';

import { UNIT_ABBREVIATIONS } from '@suite-common/suite-constants';
import { selectBitcoinAmountUnit } from '@suite-common/wallet-core';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { Select } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { setBitcoinAmountUnitsNativeThunk } from '@suite-native/send';
import { PROTO } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { PreferencesSettingsCard } from './PreferencesSettingsCard';

const bitcoinUnitsItems = [
    { label: 'Bitcoin', value: PROTO.AmountUnit.BITCOIN },
    { label: 'Satoshis', value: PROTO.AmountUnit.SATOSHI },
];

export const BitcoinUnitsSelector = () => {
    const bitcoinUnit = useSelector(selectBitcoinAmountUnit);
    const { analytics, dispatch } = useServices(injectNativeAnalytics, injectDispatch);
    const handleSelectUnit = (value: PROTO.AmountUnit) => {
        dispatch(setBitcoinAmountUnitsNativeThunk(value));
        analytics.report({
            type: events.settingsChangeBtcUnitEvent.name,
            payload: { bitcoinUnit: UNIT_ABBREVIATIONS[value] },
        });
    };

    return (
        <PreferencesSettingsCard
            iconName="currencyBtc"
            title={<Translation id="moduleSettings.preferences.bitcoinUnitsLabel" />}
        >
            <Select<PROTO.AmountUnit>
                value={bitcoinUnit}
                title={<Translation id="moduleSettings.preferences.bitcoinUnitsLabel" />}
                items={bitcoinUnitsItems}
                onSelectItem={handleSelectUnit}
                testID="@settings/localization/bitcoin-units-selector"
            />
        </PreferencesSettingsCard>
    );
};
