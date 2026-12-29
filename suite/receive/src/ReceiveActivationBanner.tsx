import { Translation } from '@suite/intl';
import { getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';
import { formatNetworkAmount, isAccountAwaitingActivation } from '@suite-common/wallet-utils';
import { Banner } from '@trezor/components';

type ReceiveActivationBannerProps = {
    account: Account;
};

export const ReceiveActivationBanner = ({ account }: ReceiveActivationBannerProps) => {
    if (
        (account.networkType !== 'ripple' && account.networkType !== 'stellar') ||
        !isAccountAwaitingActivation(account)
    ) {
        return null;
    }

    return (
        <Banner
            icon
            intent="info"
            data-testid="@wallet/receive/activation-banner"
            description={
                <Translation
                    id="TR_RECEIVE_ACTIVATE_ACCOUNT"
                    values={{
                        minBalance: formatNetworkAmount(account.misc.reserve, account.symbol),
                        displaySymbol: getNetworkDisplaySymbol(account.symbol),
                    }}
                />
            }
        />
    );
};
