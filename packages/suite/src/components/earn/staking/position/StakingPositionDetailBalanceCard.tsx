import { Translation } from '@suite/intl';
import { formatStakingAmount, getStakingPositionDetails } from '@suite-common/earn-staking';
import { hasUnvaluedLiquidStakingBalance } from '@suite-common/earn-staking-common';
import { toTokenSymbol } from '@suite-common/tokens';
import { selectFiatFromCryptoValue } from '@suite-common/wallet-core';
import { TokenIcon } from '@trezor/product-components';

import { useSelector } from '#src/hooks/suite/useSelector';

import { StakingPositionDetailBalanceCardActions } from './StakingPositionDetailBalanceCardActions';
import { StakingPositionDetailEarnMore } from './StakingPositionDetailEarnMore';
import { CardanoSwitchProviderOffer } from './cardano/CardanoSwitchProviderOffer';
import { useCardanoProviderUpdate } from './cardano/useCardanoProviderUpdate';
import { useCardanoSwitchProviderOffer } from './cardano/useCardanoSwitchProviderOffer';
import { useStakingPositionDetail } from './useStakingPositionDetail';
import { useStakingPositionEarnMore } from './useStakingPositionEarnMore';
import { EarnPositionBalanceCard } from '../../common/position/EarnPositionBalanceCard';

export const StakingPositionDetailBalanceCard = () => {
    const { account, descriptor, position } = useStakingPositionDetail();
    const { isShown: isEarnMoreShown } = useStakingPositionEarnMore();
    const providerUpdate = useCardanoProviderUpdate();
    const switchProviderOffer = useCardanoSwitchProviderOffer(providerUpdate);

    const stakedBalance = position
        ? formatStakingAmount({
              amount: position.balances.staked,
              networkSymbol: account.symbol,
          })
        : '0';

    const fiatAmount = useSelector(state =>
        selectFiatFromCryptoValue(state, stakedBalance, account.symbol),
    );

    // A liquid product holds the stake as a token of the account, so the card shows the token and
    // values it by what it is worth in the network's coin, once that is known.
    const liquidToken = getStakingPositionDetails(position, 'liquid-token');
    const stakedToken =
        liquidToken === null
            ? undefined
            : account.tokens?.find(
                  ({ contract }) => contract.toLowerCase() === liquidToken.contract,
              );
    const isValueUnavailable = position !== null && hasUnvaluedLiquidStakingBalance(position);

    const note =
        descriptor.networkType === 'cardano' && position !== null && position.targets.length > 0 ? (
            <Translation id="TR_EARN_STAKING_DETAIL_STAKED_IN_FULL_AUTOMATICALLY" />
        ) : undefined;

    const getBottomContent = () => {
        if (switchProviderOffer.isShown) {
            return (
                <CardanoSwitchProviderOffer
                    offeredDescriptor={providerUpdate.offeredDescriptor}
                    offer={switchProviderOffer}
                />
            );
        }

        if (isEarnMoreShown) {
            return <StakingPositionDetailEarnMore />;
        }

        return undefined;
    };

    return (
        <EarnPositionBalanceCard
            translationId="TR_EARN_STAKING_DETAIL_STAKED"
            data-testid="@earn/staking-position/balance"
            fiatAmount={isValueUnavailable ? null : fiatAmount}
            cryptoAmount={stakedToken?.balance ?? stakedBalance}
            symbol={stakedToken?.symbol ? toTokenSymbol(stakedToken.symbol) : account.symbol}
            tokenDecimals={stakedToken?.decimals}
            icon={
                <TokenIcon
                    networkSymbol={account.symbol}
                    contractAddress={stakedToken?.contract}
                    size={20}
                    isBordered={false}
                    isTransparent={true}
                />
            }
            note={note}
            actions={<StakingPositionDetailBalanceCardActions providerUpdate={providerUpdate} />}
            bottomContent={getBottomContent()}
        />
    );
};
