import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { SettingsAnchor } from '@suite/router';
import { getNetworksWithMevProtection } from '@suite-common/wallet-config';
import { selectIsMevProtectionEnabled, setMevProtection } from '@suite-common/wallet-core';
import { Banner, Switch } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { InfoIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { AnchoredSectionItem } from '#src/components/settings/AnchoredSectionItem';
import { useSelector } from '#src/hooks/suite/useSelector';

export const MevProtection = () => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const isMevProtectionEnabled = useSelector(selectIsMevProtectionEnabled);

    const supportedNetworks = getNetworksWithMevProtection();

    const handleSwitchChange = () => {
        const nextIsMevProtectionEnabled = !isMevProtectionEnabled;

        dispatch(setMevProtection(nextIsMevProtectionEnabled));

        analytics.report({
            type: events.settingsGeneralMevProtectionEvent.name,
            payload: { value: nextIsMevProtectionEnabled },
        });
    };

    return (
        <AnchoredSectionItem
            anchorId={SettingsAnchor.MevProtection}
            title={<Translation id="TR_MEV" />}
            description={<Translation id="TR_MEV_DESCRIPTION" />}
            bottomContent={
                <Banner
                    intent="neutral"
                    icon={InfoIcon}
                    description={
                        <Translation id="TR_MEV_AVAILABLE_ON" values={{ supportedNetworks }} />
                    }
                />
            }
            actions={
                <Switch
                    isChecked={isMevProtectionEnabled}
                    onChange={handleSwitchChange}
                    data-testid="@settings/mev-protection-switch"
                />
            }
        />
    );
};
