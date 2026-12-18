import { useSelector } from 'react-redux';

import { getNetworksWithMevProtection } from '@suite-common/wallet-config';
import { selectIsMevProtectionEnabled, setMevProtection } from '@suite-common/wallet-core';
import { BannerInline, TouchableSwitchRow } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

export const ToggleMevProtectionCard = () => {
    const isMevProtectionEnabled = useSelector(selectIsMevProtectionEnabled);
    const { dispatch } = useServices(injectDispatch);

    const handleToggle = (value: boolean) => {
        dispatch(setMevProtection(value));
    };

    return (
        <TouchableSwitchRow
            icon="shieldCheckered"
            text={<Translation id="moduleSettings.security.mevProtection.title" />}
            accessibilityLabel="MEV protection"
            description={<Translation id="moduleSettings.security.mevProtection.subtitle" />}
            isChecked={isMevProtectionEnabled}
            onChange={handleToggle}
        >
            <BannerInline
                intent="neutral"
                title={
                    <Translation
                        id="moduleSettings.availableOn"
                        values={{ supportedNetworks: getNetworksWithMevProtection() }}
                    />
                }
            />
        </TouchableSwitchRow>
    );
};
