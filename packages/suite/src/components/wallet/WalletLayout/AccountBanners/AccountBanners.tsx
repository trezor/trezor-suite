import { ContextMessage } from '@suite/message-system';
import { selectRouteName } from '@suite/router';
import { Context } from '@suite-common/message-system';
import { selectEvmAccountMembers } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { Column } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';

import { AccountImported } from './AccountImported';
import { AccountOutOfSync } from './AccountOutOfSync';
import { AccountBackendDisconnected, BackendDisconnected } from './BackendDisconnected';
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
    const isOverview = routeName === 'wallet-index' || routeName === 'wallet-details';
    const members = useSelector(state =>
        selectEvmAccountMembers(state, isOverview ? account?.key : undefined),
    );
    const isEvmOverview = members.length > 0;

    return (
        <Column gap={12}>
            {isEvmOverview ? (
                members.map(member => (
                    <AccountBackendDisconnected key={member.key} account={member} showNetwork />
                ))
            ) : (
                <BackendDisconnected />
            )}
            <DeviceUnavailable />
            <TorDisconnected accountType={account?.accountType} />
            <ReserveBanner account={account} />
            <AccountImported isImported={account?.imported} />
            <AccountOutOfSync account={account} />
            {!isEvmOverview && <EvmExplanationBanner networkSymbol={account?.symbol} />}
            <TaprootBanner account={account} />
            <CardanoLegacyBanner account={account} />
            {account?.networkType === 'stellar' && routeName === 'wallet-index' && (
                <StellarLimitedHistoryBanner />
            )}
            {!isEvmOverview && account?.symbol && <StakingBanner account={account} />}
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
