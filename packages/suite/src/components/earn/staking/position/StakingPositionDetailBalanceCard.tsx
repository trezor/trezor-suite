import { Translation } from '@suite/intl';
import { formatStakingAmount } from '@suite-common/earn-staking';
import { getStakingEarningAmount } from '@suite-common/earn-staking-common';
import { selectFiatFromCryptoValue } from '@suite-common/wallet-core';
import { TokenIcon } from '@trezor/product-components';

import { useSelector } from '#src/hooks/suite/useSelector';

import { StakingPositionDetailBalanceCardActions } from './StakingPositionDetailBalanceCardActions';
import { StakingPositionDetailEarnMore } from './StakingPositionDetailEarnMore';
import { CardanoSwitchProviderOffer } from './cardano/CardanoSwitchProviderOffer';
import { useCardanoSwitchProviderOffer } from './cardano/useCardanoSwitchProviderOffer';
import { useStakedElsewhere } from './useStakedElsewhere';
import { useStakingPositionDetail } from './useStakingPositionDetail';
import { useStakingPositionEarnMore } from './useStakingPositionEarnMore';
import { EarnPositionBalanceCard } from '../../common/position/EarnPositionBalanceCard';

export const StakingPositionDetailBalanceCard = () => {
    const { account, descriptor, position } = useStakingPositionDetail();
    const { isOnlyStakedElsewhere } = useStakedElsewhere();
    const { isShown: isEarnMoreShown } = useStakingPositionEarnMore();
    const { isShown: isSwitchProviderOfferShown } = useCardanoSwitchProviderOffer();

    const stakedBalance = position
        ? formatStakingAmount({
              amount: getStakingEarningAmount(position.balances),
              networkSymbol: account.symbol,
          })
        : '0';

    const fiatAmount = useSelector(state =>
        selectFiatFromCryptoValue(state, stakedBalance, account.symbol),
    );

    // An account that stakes only outside of Suite gets the offer of the product instead.
    if (isOnlyStakedElsewhere) {
        return null;
    }

    const icon = (
        <TokenIcon
            networkSymbol={account.symbol}
            size={20}
            isBordered={false}
            isTransparent={true}
        />
    );

    // A liquid position stakes the balance itself, as a Cardano delegation does, so the staked
    // amount stays spendable.
    const note =
        descriptor.networkType === 'cardano' ? (
            <Translation id="TR_EARN_STAKING_DETAIL_STAKED_IN_FULL_AUTOMATICALLY" />
        ) : undefined;

    const actions = <StakingPositionDetailBalanceCardActions />;

    // A delegation that should move to the offered provider is offered what it would earn there;
    // any other position what it would earn staking more.
    const bottomContent = (() => {
        if (isSwitchProviderOfferShown) {
            return <CardanoSwitchProviderOffer />;
        }

        if (isEarnMoreShown) {
            return <StakingPositionDetailEarnMore />;
        }

        return undefined;
    })();

    return (
        <EarnPositionBalanceCard
            translationId="TR_EARN_STAKING_DETAIL_STAKED"
            data-testid="@earn/staking-position/balance"
            fiatAmount={fiatAmount}
            cryptoAmount={stakedBalance}
            symbol={account.symbol}
            icon={icon}
            note={note}
            actions={actions}
            bottomContent={bottomContent}
        />
    );
};
