import { type ReactNode } from 'react';

import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { type NetworkType, getNetwork } from '@suite-common/wallet-config';
import type { Account } from '@suite-common/wallet-types';
import { formatNetworkAmount, isAccountBelowReserve } from '@suite-common/wallet-utils';
import { Banner } from '@trezor/components';
import { HELP_CENTER_XLM_URL, HELP_CENTER_XRP_URL } from '@trezor/urls';

const getReserveLearnMoreUrl = (networkType: NetworkType) => {
    switch (networkType) {
        case 'ripple':
            return HELP_CENTER_XRP_URL;
        case 'stellar':
            return HELP_CENTER_XLM_URL;
        default:
            return undefined;
    }
};

type ReserveWarningProps = {
    networkType: NetworkType;
    description: ReactNode;
};

export const ReserveWarning = ({ networkType, description }: ReserveWarningProps) => {
    const learnMoreUrl = getReserveLearnMoreUrl(networkType);

    if (learnMoreUrl === undefined) return null;

    return (
        <Banner
            intent="warning"
            data-testid="@wallet/account-banner/reserve"
            rightContent={
                <Banner.Button href={learnMoreUrl}>
                    <Translation id="TR_LEARN_MORE" />
                </Banner.Button>
            }
            description={description}
        />
    );
};

interface ReserveBannerProps {
    account: Account | undefined;
}

export const ReserveBanner = ({ account }: ReserveBannerProps) => {
    if (
        account === undefined ||
        (account.networkType !== 'ripple' && account.networkType !== 'stellar') ||
        !isAccountBelowReserve(account)
    ) {
        return null;
    }

    return (
        <ReserveWarning
            networkType={account.networkType}
            description={
                <Translation
                    id="TR_RESERVE_INFO"
                    values={{
                        minBalance: formatNetworkAmount(account.misc.reserve, account.symbol),
                        networkName: getNetwork(account.symbol).name,
                        displaySymbol: <AssetSymbol networkSymbol={account.symbol} />,
                    }}
                />
            }
        />
    );
};
