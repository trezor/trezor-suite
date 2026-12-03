import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { formatStakingAmount } from '@suite-common/earn-staking';
import { useFormatters } from '@suite-common/formatters';
import { selectFiatFromCryptoValue } from '@suite-common/wallet-core';
import { Banner } from '@trezor/components';
import { PuzzlePieceIcon } from '@trezor/icons';

import { useSelector } from '#src/hooks/suite/useSelector';

import { useStakedElsewhere } from './useStakedElsewhere';
import { useStakingPositionDetail } from './useStakingPositionDetail';

type StakingPositionDetailStakedElsewhereBannerProps = {
    /**
     * The page places the notice twice and each place shows it for one state: above the offer of
     * the product when the account stakes only elsewhere, below the position when it stakes here too.
     */
    showFor: 'only-staked-elsewhere' | 'also-staked-here';
};

export const StakingPositionDetailStakedElsewhereBanner = ({
    showFor,
}: StakingPositionDetailStakedElsewhereBannerProps) => {
    const { BaseCurrencyAmountFormatter, CryptoAmountFormatter } = useFormatters();

    const { account } = useStakingPositionDetail();
    const { amount, hasStakeElsewhere, isOnlyStakedElsewhere } = useStakedElsewhere();

    const stakedElsewhere = formatStakingAmount({ amount, networkSymbol: account.symbol });

    const fiatAmount = useSelector(state =>
        selectFiatFromCryptoValue(state, stakedElsewhere, account.symbol),
    );

    const isShown = isOnlyStakedElsewhere === (showFor === 'only-staked-elsewhere');

    if (!hasStakeElsewhere || !isShown) {
        return null;
    }

    const formattedAmount = CryptoAmountFormatter.format(stakedElsewhere, {
        symbol: account.symbol,
        isBalance: true,
        withSymbol: true,
        formatStyle: 'compact-balance',
    });

    return (
        <Banner
            icon={PuzzlePieceIcon}
            intent="neutral"
            data-testid="@earn/staking-position/staked-elsewhere-banner"
            title={<Translation id="TR_EARN_STAKING_DETAIL_STAKED_ELSEWHERE_TITLE" />}
            description={
                <HiddenPlaceholder>
                    {fiatAmount === null ? (
                        <Translation
                            id="TR_EARN_STAKING_DETAIL_STAKED_ELSEWHERE_TEXT_WITHOUT_FIAT"
                            values={{ amount: formattedAmount }}
                        />
                    ) : (
                        <Translation
                            id="TR_EARN_STAKING_DETAIL_STAKED_ELSEWHERE_TEXT"
                            values={{
                                amount: formattedAmount,
                                fiatAmount: BaseCurrencyAmountFormatter.format(fiatAmount),
                            }}
                        />
                    )}
                </HiddenPlaceholder>
            }
        />
    );
};
