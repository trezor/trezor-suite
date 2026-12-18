import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { type StakingRateKind } from '@suite-common/earn-staking-common';
import { useFormatters } from '@suite-common/formatters';
import { isApyAvailable } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { TokenIcon } from '@trezor/product-components';

import { ApyValue } from '#src/components/earn/common/ApyValue';

import { EarnRateBreakdown } from '../common/EarnRateBreakdown';
import { EarnRateBreakdownRow } from '../common/EarnRateBreakdownRow';
import { EarnRateTooltip } from '../common/EarnRateTooltip';

type StakingRateTooltipProps = {
    networkSymbol: NetworkSymbol;
    rate: number | null;
    rateKind: StakingRateKind | null;
    /** Shows the rate with the kind it is quoted as, such as "~4% APY", instead of "~4%". */
    withRateKind?: boolean;
};

export const StakingRateTooltip = ({
    networkSymbol,
    rate,
    rateKind,
    withRateKind = false,
}: StakingRateTooltipProps) => {
    const { PercentageFormatter } = useFormatters();

    if (rate === null || rateKind === null) {
        return <ApyValue apy={rate} />;
    }

    const isApr = rateKind === 'apr';
    const percent = PercentageFormatter.format(rate);
    const value = isApr ? (
        <Translation id="TR_EARN_APR_APPROX" values={{ aprPercent: percent }} />
    ) : (
        <Translation id="TR_EARN_APY_APPROX" values={{ apyPercent: percent }} />
    );

    const shownValue = withRateKind ? value : <ApyValue apy={rate} />;

    if (!isApyAvailable(rate)) {
        return shownValue;
    }

    return (
        <EarnRateTooltip
            content={
                <EarnRateBreakdown
                    titleId={isApr ? 'TR_EARN_STAKING_APR_TOOLTIP' : 'TR_EARN_STAKING_APY_TOOLTIP'}
                    footerId={
                        isApr
                            ? 'TR_EARN_STAKING_APR_TOOLTIP_FOOTER'
                            : 'TR_EARN_STAKING_APY_TOOLTIP_FOOTER'
                    }
                >
                    <EarnRateBreakdownRow
                        icon={
                            <TokenIcon networkSymbol={networkSymbol} size={20} isBordered={false} />
                        }
                        symbol={<AssetSymbol networkSymbol={networkSymbol} />}
                        descriptionId={
                            isApr
                                ? 'TR_EARN_STAKING_APR_DESCRIPTION'
                                : 'TR_EARN_STAKING_APY_DESCRIPTION'
                        }
                        value={value}
                        hasRate
                    />
                </EarnRateBreakdown>
            }
        >
            {shownValue}
        </EarnRateTooltip>
    );
};
