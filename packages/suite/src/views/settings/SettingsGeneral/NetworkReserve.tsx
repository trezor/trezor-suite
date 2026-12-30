import { events, injectDesktopAnalytics } from '@suite/analytics';
import { LearnMoreButton } from '@suite/external-links';
import { Translation } from '@suite/intl';
import { SettingsAnchor } from '@suite/router';
import { getNetworksWithNativeTokenReserve } from '@suite-common/wallet-config';
import { selectIsNetworkReserveEnabled, setNetworkReserve } from '@suite-common/wallet-core';
import { Banner, Column, Switch } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { InfoIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';
import { NETWORK_RESERVE_URL } from '@trezor/urls';

import { AnchoredSectionItem } from '#src/components/settings/AnchoredSectionItem';
import { useSelector } from '#src/hooks/suite/useSelector';

export const NetworkReserve = () => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const isNetworkReserveEnabled = useSelector(selectIsNetworkReserveEnabled);

    const supportedNetworks = getNetworksWithNativeTokenReserve();

    const handleSwitchChange = () => {
        const nextIsNetworkReserveEnabled = !isNetworkReserveEnabled;

        dispatch(setNetworkReserve(nextIsNetworkReserveEnabled));

        analytics.report({
            type: events.settingsGeneralNetworkReserveEvent.name,
            payload: { value: nextIsNetworkReserveEnabled },
        });
    };

    return (
        <AnchoredSectionItem
            anchorId={SettingsAnchor.NetworkReserve}
            title={<Translation id="TR_NETWORK_RESERVE" />}
            description={<Translation id="TR_NETWORK_RESERVE_DESCRIPTION" />}
            bottomContent={
                <Column gap={8} alignItems="flex-start">
                    <Banner
                        intent="neutral"
                        icon={InfoIcon}
                        description={
                            <Translation id="TR_MEV_AVAILABLE_ON" values={{ supportedNetworks }} />
                        }
                    />

                    <LearnMoreButton url={NETWORK_RESERVE_URL} />
                </Column>
            }
            actions={<Switch isChecked={isNetworkReserveEnabled} onChange={handleSwitchChange} />}
        />
    );
};
