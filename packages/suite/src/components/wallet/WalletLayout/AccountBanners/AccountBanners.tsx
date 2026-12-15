import { ContextMessage } from '@suite/message-system';
import { selectRouteName } from '@suite/router';
import { Context } from '@suite-common/message-system';
import { type DeviceKey } from '@suite-common/suite-types';
import { type Account } from '@suite-common/wallet-types';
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
    deviceKey: DeviceKey | undefined;
};

export const AccountBanners = ({ account, deviceKey }: AccountBannersProps) => {
    const routeName = useSelector(selectRouteName);

    return (
        <Column gap={12}>
            <BackendDisconnected />
            <DeviceUnavailable deviceKey={deviceKey} />
            <TorDisconnected accountType={account?.accountType} />
            <ReserveBanner account={account} />
            <AccountImported account={account} />
            <AccountOutOfSync account={account} />
            <EvmExplanationBanner account={account} />
            <TaprootBanner account={account} />
            <CardanoLegacyBanner account={account} />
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
