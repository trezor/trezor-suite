import { Translation } from '@suite/intl';
import { useFormatters } from '@suite-common/formatters';
import { selectFiatFromCryptoValue } from '@suite-common/wallet-core';

import { useSelector } from '#src/hooks/suite/useSelector';

import { StakingPositionDetailOfferRow } from './StakingPositionDetailOfferRow';
import { useFormatCompactAmount } from './useFormatCompactAmount';
import { useStakingPositionDetail } from './useStakingPositionDetail';
import { useStakingPositionEarnMore } from './useStakingPositionEarnMore';

// What a year at the product rate would add on the balance the account could stake today, or the
// minimum stake when the balance falls short of it. The card that places it asks
// useStakingPositionEarnMore whether to show it.
export const StakingPositionDetailEarnMore = () => {
    const { BaseCurrencyAmountFormatter } = useFormatters();

    const { account, descriptor } = useStakingPositionDetail();
    const { isEarningMore, hasEnoughBalance, minStakeAmount, stakeableBalance, yearlyRewards } =
        useStakingPositionEarnMore();

    const { symbol } = account;
    const formatAmount = useFormatCompactAmount(symbol);

    const fiatAmount = useSelector(state =>
        selectFiatFromCryptoValue(state, yearlyRewards, symbol),
    );

    const title = (
        <Translation
            id={
                isEarningMore
                    ? 'TR_EARN_STAKING_DETAIL_EARN_MORE_TITLE'
                    : 'TR_EARN_STAKING_DETAIL_EARN_TITLE'
            }
        />
    );

    if (!hasEnoughBalance) {
        return (
            <StakingPositionDetailOfferRow
                data-testid="@earn/staking-position/earn-more"
                visibility="public"
                title={title}
                description={
                    <Translation
                        id={
                            descriptor.networkType === 'tron'
                                ? 'TR_EARN_STAKING_DETAIL_EARN_NETWORK_FEE_MAY_APPLY'
                                : 'TR_EARN_STAKING_DETAIL_EARN_NETWORK_FEE_APPLIES'
                        }
                    />
                }
                value={formatAmount(minStakeAmount)}
                valueIntent="neutral"
                valueDescription={<Translation id="TR_EARN_STAKING_DETAIL_EARN_MINIMUM_STAKE" />}
            />
        );
    }

    return (
        <StakingPositionDetailOfferRow
            data-testid="@earn/staking-position/earn-more"
            title={title}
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
