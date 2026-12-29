import { ContextMessage } from '@suite/message-system';
import { selectRouteName } from '@suite/router';
import { Context } from '@suite-common/message-system';
import { type Account } from '@suite-common/wallet-types';
import {
    isAccountAwaitingActivation,
    isCardanoLegacyAccountWithFunds,
} from '@suite-common/wallet-utils';
import { Column } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';

import { AccountImported } from './AccountImported';
import { AccountOutOfSync } from './AccountOutOfSync';
import { BackendDisconnected } from './BackendDisconnected';
import { CardanoLegacyBanner } from './CardanoLegacyBanner';
import { CardanoNotEarningBanner } from './CardanoNotEarningBanner';
import { DeviceUnavailable } from './DeviceUnavailable';
import { EvmExplanationBanner } from './EvmExplanationBanner';
import { ReserveBanner } from './ReserveBanner';
import { StakingBanner } from './StakingBanner';
import { StellarLimitedHistoryBanner } from './StellarLimitedHistoryBanner';
import { TaprootBanner } from './TaprootBanner';
import { TorDisconnected } from './TorDisconnected';

type AccountBannersProps = {
    account?: Account;
};

export const AccountBanners = ({ account }: AccountBannersProps) => {
    const routeName = useSelector(selectRouteName);
    const isActivationToldInReceive =
        routeName === 'wallet-receive' && !!account && isAccountAwaitingActivation(account);

    return (
        <Column gap={12}>
            <BackendDisconnected />
            <DeviceUnavailable />
            <TorDisconnected accountType={account?.accountType} />
            {!isActivationToldInReceive && <ReserveBanner account={account} />}
            <AccountImported isImported={account?.imported} />
            <AccountOutOfSync account={account} />
            <EvmExplanationBanner networkSymbol={account?.symbol} />
            <TaprootBanner account={account} />
            {account && isCardanoLegacyAccountWithFunds(account) && <CardanoLegacyBanner />}
            {account?.networkType === 'stellar' && routeName === 'wallet-index' && (
                <StellarLimitedHistoryBanner />
            )}
            {account?.symbol && <StakingBanner account={account} />}
            {account && <CardanoNotEarningBanner account={account} />}
            {account?.symbol && account?.accountType && (
                <ContextMessage
                    context={[
                        Context.getAccount(account.symbol),
                        Context.getAccount(account.symbol, account.accountType),
                    ]}
                />
            )}
        </Column>
    );
};
