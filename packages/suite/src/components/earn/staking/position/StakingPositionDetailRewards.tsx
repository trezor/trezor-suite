import { Translation } from '@suite/intl';
import { formatStakingAmount } from '@suite-common/earn-staking';
import { type StakingAmount } from '@suite-common/earn-staking-common';
import { selectFiatFromCryptoValue } from '@suite-common/wallet-core';
import { Skeleton } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { useSelector } from '#src/hooks/suite/useSelector';

import { StakingPositionAmount } from './StakingPositionAmount';

type StakingPositionDetailRewardsProps = {
    networkSymbol: NetworkSymbol;
    amount: StakingAmount | null;
    isLoading?: boolean;
    'data-testid': string;
};

export const StakingPositionDetailRewards = ({
    networkSymbol,
    amount,
    isLoading = false,
    'data-testid': dataTestId,
}: StakingPositionDetailRewardsProps) => {
    const rewards = amount
        ? formatStakingAmount({
              amount,
              networkSymbol,
          })
        : null;

    const fiatAmount = useSelector(state =>
        selectFiatFromCryptoValue(state, rewards ?? '0', networkSymbol),
    );

    if (isLoading) {
        return <Skeleton width={80} height={20} animate />;
    }

    if (rewards === null) {
        return <Translation id="TR_EARN_N_A" />;
    }

    return (
        <StakingPositionAmount
            cryptoAmount={rewards}
            fiatAmount={fiatAmount}
            symbol={networkSymbol}
            data-testid={dataTestId}
        />
    );
};
