import { Translation } from '@suite/intl';
import { formatStakingAmount } from '@suite-common/earn-staking';
import { type StakingAmount } from '@suite-common/earn-staking-common';
import { useFormatters } from '@suite-common/formatters';
import { selectFiatFromCryptoValue } from '@suite-common/wallet-core';

import { CompactCryptoAmount } from '#src/components/earn/common/CompactCryptoAmount';
import { useSelector } from '#src/hooks/suite/useSelector';

import { StakingPositionDetailMinimumBalanceRow } from './StakingPositionDetailMinimumBalanceRow';
import { StakingPositionDetailOfferRow } from './StakingPositionDetailOfferRow';
import { useStakingPositionDetail } from './useStakingPositionDetail';
import { useStakingPositionEarnMore } from './useStakingPositionEarnMore';

export const StakingPositionDetailEarnMore = () => {
    const { BaseCurrencyAmountFormatter, CryptoAmountFormatter } = useFormatters();

    const { account, descriptor } = useStakingPositionDetail();

    const { isEarningMore, hasEnoughBalance, stakeableBalance, yearlyRewards } =
        useStakingPositionEarnMore();

    const { symbol } = account;
    const { limits } = descriptor;

    // A limit reads exactly, where a balance reads compact: 1.02 SOL must not round to 1.
    const formatLimit = (amount: StakingAmount) =>
        CryptoAmountFormatter.format(formatStakingAmount({ amount, networkSymbol: symbol }), {
            symbol,
            isBalance: true,
            withSymbol: true,
        });

    const fiatAmount = useSelector(state =>
        selectFiatFromCryptoValue(state, yearlyRewards, symbol),
    );

    if (!hasEnoughBalance) {
        return (
            <StakingPositionDetailMinimumBalanceRow
                data-testid="@earn/staking-position/earn-more"
                title={
                    <Translation
                        id={
                            isEarningMore
                                ? 'TR_EARN_STAKING_DETAIL_MINIMUM_BALANCE_MORE_TITLE'
                                : 'TR_EARN_STAKING_DETAIL_MINIMUM_BALANCE_TITLE'
                        }
                        values={{ amount: formatLimit(limits.minBalanceForStaking) }}
                    />
                }
                description={
                    descriptor.networkType === 'tron' ? (
                        <Translation id="TR_EARN_STAKING_DETAIL_EARN_NETWORK_FEE_MAY_APPLY" />
                    ) : (
                        <Translation
                            id="TR_EARN_STAKING_DETAIL_MINIMUM_BALANCE_BREAKDOWN"
                            values={{
                                minimumStake: formatLimit(limits.minStakeAmount),
                                feeReserve: formatLimit(limits.minWithdrawalAmount),
                            }}
                        />
                    )
                }
            />
        );
    }

    return (
        <StakingPositionDetailOfferRow
            data-testid="@earn/staking-position/earn-more"
            title={
                <Translation
                    id={
                        isEarningMore
                            ? 'TR_EARN_STAKING_DETAIL_EARN_MORE_TITLE'
                            : 'TR_EARN_STAKING_DETAIL_EARN_TITLE'
                    }
                />
            }
            description={
                <Translation
                    id="TR_EARN_STAKING_DETAIL_EARN_MORE_AVAILABLE"
                    values={{
                        amount: <CompactCryptoAmount value={stakeableBalance} symbol={symbol} />,
                    }}
                />
            }
            value={
                fiatAmount === null ? null : (
                    <Translation
                        id={
                            isEarningMore
                                ? 'TR_EARN_STAKING_DETAIL_EARN_MORE_A_YEAR'
                                : 'TR_EARN_STAKING_DETAIL_EARN_A_YEAR'
                        }
                        values={{ amount: <BaseCurrencyAmountFormatter value={fiatAmount} /> }}
                    />
                )
            }
            valueDescription={
                isEarningMore ? (
                    <Translation
                        id="TR_EARN_STAKING_DETAIL_EARN_MORE_CRYPTO"
                        values={{
                            amount: <CompactCryptoAmount value={yearlyRewards} symbol={symbol} />,
                        }}
                    />
                ) : (
                    <CompactCryptoAmount value={yearlyRewards} symbol={symbol} />
                )
            }
        />
    );
};
