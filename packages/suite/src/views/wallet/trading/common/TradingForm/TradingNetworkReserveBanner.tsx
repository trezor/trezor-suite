import { Translation } from '@suite/intl';
import { SettingsAnchor, gotoThunk } from '@suite/router';
import { getNetwork } from '@suite-common/wallet-config';
import { selectIsNetworkReserveEnabled } from '@suite-common/wallet-core';
import { getNetworkReserve } from '@suite-common/wallet-utils';
import { Banner } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

interface TradingNetworkReserveBannerProps {
    symbol: NetworkSymbol;
    contractAddress?: string;
}

export const TradingNetworkReserveBanner = ({
    symbol,
    contractAddress,
}: TradingNetworkReserveBannerProps) => {
    const { dispatch } = useServices(injectDispatch);
    const isNetworkReserveEnabled = useSelector(selectIsNetworkReserveEnabled);

    const onManageClick = () => {
        dispatch(
            gotoThunk({
                routeName: 'settings-index',
                preserveParams: true,
                anchor: SettingsAnchor.NetworkReserve,
            }),
        );
    };

    if (!isNetworkReserveEnabled) return null;

    const networkReserve = getNetworkReserve({
        symbol,
        contractAddress,
        isEnabled: isNetworkReserveEnabled,
    });
    if (!networkReserve) return null;

    const network = getNetwork(symbol);

    return (
        <Banner
            data-testid="@send/network-reserve-banner"
            intent="info"
            rightContent={
                <Banner.Button onClick={onManageClick}>
                    <Translation id="TR_NETWORK_RESERVE_MANAGE" />
                </Banner.Button>
            }
            description={
                <Translation
                    id="TR_NETWORK_RESERVE_BANNER"
                    values={{
                        amount: networkReserve,
                        displaySymbol: network.displaySymbol,
                    }}
                />
            }
        />
    );
};
