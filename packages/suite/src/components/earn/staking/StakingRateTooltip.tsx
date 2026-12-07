import { type ReactNode } from 'react';

import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { type StakingRateKind } from '@suite-common/earn-staking-common';
import { useFormatters } from '@suite-common/formatters';
import { isApyAvailable } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { TokenIcon } from '@trezor/product-components';

import { ApyValue } from '#src/views/wallet/staking/components/ApyValue';

import { EarnRateBreakdown } from '../common/EarnRateBreakdown';
import { EarnRateBreakdownRow } from '../common/EarnRateBreakdownRow';
import { EarnRateTooltip } from '../common/EarnRateTooltip';

type StakingRateTooltipProps = {
    networkSymbol: NetworkSymbol;
    rate: number | null;
    rateKind: StakingRateKind | null;
    children?: ReactNode;
};

export const StakingRateTooltip = ({
    networkSymbol,
    rate,
    rateKind,
    children,
}: StakingRateTooltipProps) => {
    const { PercentageFormatter } = useFormatters();

    if (rate === null || rateKind === null) {
        return children ?? <ApyValue apy={rate} />;
    }

    const isApr = rateKind === 'apr';
    const percent = PercentageFormatter.format(rate);
    const value = isApr ? (
        <Translation id="TR_EARN_APR_APPROX" values={{ aprPercent: percent }} />
    ) : (
        <Translation id="TR_EARN_APY_APPROX" values={{ apyPercent: percent }} />
    );

    if (!isApyAvailable(rate)) {
        return children ?? value;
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
            {children ?? value}
        </EarnRateTooltip>
    );
};
