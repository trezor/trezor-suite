import { type ReactNode } from 'react';

import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { getNetwork } from '@suite-common/wallet-config';
import type { Account } from '@suite-common/wallet-types';
import { formatNetworkAmount, isAccountBelowReserve } from '@suite-common/wallet-utils';
import { Banner } from '@trezor/components';
import { HELP_CENTER_XLM_URL, HELP_CENTER_XRP_URL } from '@trezor/urls';

interface ReserveBannerProps {
    account: Account | undefined;
    title?: ReactNode;
}

export const ReserveBanner = ({ account, title }: ReserveBannerProps) => {
    let learnMoreUrl: string;

    switch (account?.networkType) {
        case 'ripple':
            learnMoreUrl = HELP_CENTER_XRP_URL;
            break;
        case 'stellar':
            learnMoreUrl = HELP_CENTER_XLM_URL;
            break;
        default:
            return null;
    }

    return isAccountBelowReserve(account) ? (
        <Banner
            intent="warning"
            title={title}
            data-testid="@wallet/account-banner/reserve"
            rightContent={
                <Banner.Button href={learnMoreUrl}>
                    <Translation id="TR_LEARN_MORE" />
                </Banner.Button>
            }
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
    ) : null;
};
