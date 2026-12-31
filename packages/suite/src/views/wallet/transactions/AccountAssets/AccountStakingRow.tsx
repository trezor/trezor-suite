import { AssetItemIdentityLayout } from '@suite/assets';
import { Translation } from '@suite/intl';
import {
    selectStakingAccountEarningStatus,
    useNetworkStakingRate,
} from '@suite-common/earn-staking';
import { useFormatters } from '@suite-common/formatters';
import { type AccountKey, type AssetBalance } from '@suite-common/wallet-types';
import { isApyAvailable } from '@suite-common/wallet-utils';
import { Badge, IconCircle } from '@trezor/components';
import { PiggyBankFilledIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AssetTableRowView } from '#src/components/wallet/assets/AssetTableRowView';
import { StakingRateText } from '#src/components/wallet/assets/StakingRateText';
import { useOpenAccountStaking } from '#src/components/wallet/assets/useOpenAccountStaking';
import { useSelector } from '#src/hooks/suite/useSelector';

type AccountStakingRowProps = {
    accountKey: AccountKey;
    networkSymbol: NetworkSymbol;
    /** Left out for a stake inside the balance, which the coin's row already shows. */
    balance: AssetBalance | null;
};

/**
 * A Home asset row with what one account stakes of its coin, and the rate the stake earns, drawn as
 * the mobile staking row is, with a piggy bank and no price; it opens the account's Staking.
 */
export const AccountStakingRow = ({
    accountKey,
    networkSymbol,
    balance,
}: AccountStakingRowProps) => {
    const { NetworkNameFormatter } = useFormatters();
    const openAccountStaking = useOpenAccountStaking({ from: 'account-overview' });
    const { rate, rateKind } = useNetworkStakingRate({ networkSymbol, accountKey });
    const earningStatus = useSelector(state =>
        selectStakingAccountEarningStatus(state, accountKey),
    );
    const isNotEarning = earningStatus === 'not-earning';

    return (
        <AssetTableRowView
            isStaking
            networkSymbol={networkSymbol}
            identity={
                <AssetItemIdentityLayout
                    icon={<IconCircle icon={PiggyBankFilledIcon} size={40} intent="neutral" />}
                    primaryContent={<Translation id="TR_EARN_STAKING" />}
                    secondaryContent={<NetworkNameFormatter value={networkSymbol} />}
                    data-testid="@dashboard/home-asset/name"
                    badge={
                        (isNotEarning || isApyAvailable(rate)) &&
                        rateKind !== null && (
                            <Badge intent={isNotEarning ? 'neutral' : 'brand'} size="small">
                                <StakingRateText
                                    rate={rate}
                                    rateKind={rateKind}
                                    earningStatus={earningStatus}
                                />
                            </Badge>
                        )
                    }
                />
            }
            balance={balance}
            onOpen={() => openAccountStaking({ accountKey, networkSymbol })}
            data-testid={`@wallet/account-asset/${networkSymbol}/staking`}
        />
    );
};
