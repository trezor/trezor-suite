import { Translation } from '@suite/intl';
import { useFormatters } from '@suite-common/formatters';
import { selectFiatFromCryptoValue } from '@suite-common/wallet-core';

import { useSelector } from '#src/hooks/suite/useSelector';

import { StakingPositionDetailMinimumBalanceRow } from './StakingPositionDetailMinimumBalanceRow';
import { StakingPositionDetailOfferRow } from './StakingPositionDetailOfferRow';
import { useFormatCompactAmount } from './useFormatCompactAmount';
import { useStakingPositionDetail } from './useStakingPositionDetail';
import { useStakingPositionEarnMore } from './useStakingPositionEarnMore';

export const StakingPositionDetailEarnMore = () => {
    const { BaseCurrencyAmountFormatter, CryptoAmountFormatter } = useFormatters();

    const { account, descriptor } = useStakingPositionDetail();

    const {
        isEarningMore,
        hasEnoughBalance,
        minimumBalance,
        minimumStake,
        feeReserve,
        stakeableBalance,
        yearlyRewards,
    } = useStakingPositionEarnMore();

    const { symbol } = account;
    const formatAmount = useFormatCompactAmount(symbol);

    const formatLimit = (amount: string) =>
        CryptoAmountFormatter.format(amount, { symbol, isBalance: true, withSymbol: true });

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
                        values={{ amount: formatLimit(minimumBalance) }}
                    />
                }
                description={
                    descriptor.networkType === 'tron' ? null : (
                        <Translation
                            id="TR_EARN_STAKING_DETAIL_MINIMUM_BALANCE_BREAKDOWN"
                            values={{
                                minimumStake: formatLimit(minimumStake),
                                feeReserve: formatLimit(feeReserve),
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
                    values={{ amount: formatAmount(stakeableBalance) }}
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
                        values={{ amount: BaseCurrencyAmountFormatter.format(fiatAmount) }}
                    />
                )
            }
            valueDescription={
                isEarningMore ? (
                    <Translation
                        id="TR_EARN_STAKING_DETAIL_EARN_MORE_CRYPTO"
                        values={{ amount: formatAmount(yearlyRewards) }}
                    />
                ) : (
                    formatAmount(yearlyRewards)
                )
            }
        />
    );
};
