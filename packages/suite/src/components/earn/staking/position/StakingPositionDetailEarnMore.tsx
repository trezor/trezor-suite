import { Translation } from '@suite/intl';
import { useFormatters } from '@suite-common/formatters';
import { selectFiatFromCryptoValue } from '@suite-common/wallet-core';

import { useSelector } from '#src/hooks/suite/useSelector';

import { StakingPositionDetailOfferRow } from './StakingPositionDetailOfferRow';
import { useStakingPositionDetail } from './useStakingPositionDetail';
import { useStakingPositionEarnMore } from './useStakingPositionEarnMore';

// What a year at the product rate would add on the balance the account could stake today. The
// card that places it asks useStakingPositionEarnMore whether to show it.
export const StakingPositionDetailEarnMore = () => {
    const { BaseCurrencyAmountFormatter, CryptoAmountFormatter } = useFormatters();

    const { account } = useStakingPositionDetail();
    const { isEarningMore, stakeableBalance, yearlyRewards } = useStakingPositionEarnMore();

    const { symbol } = account;

    const fiatAmount = useSelector(state =>
        selectFiatFromCryptoValue(state, yearlyRewards, symbol),
    );

    const formatAmount = (amount: string) =>
        CryptoAmountFormatter.format(amount, {
            symbol,
            isBalance: true,
            withSymbol: true,
            formatStyle: 'compact-balance',
        });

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
            fiatGain={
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
            cryptoGain={
                <Translation
                    id={
                        isEarningMore
                            ? 'TR_EARN_STAKING_DETAIL_EARN_MORE_CRYPTO'
                            : 'TR_EARN_STAKING_DETAIL_EARN_CRYPTO'
                    }
                    values={{ amount: formatAmount(yearlyRewards) }}
                />
            }
        />
    );
};
