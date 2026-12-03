import { Translation } from '@suite/intl';
import { type StakingRateKind } from '@suite-common/earn-staking-common';
import { Text } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { type TypographyStyle } from '@trezor/theme';

import { StakingRateTooltip } from '../../staking/StakingRateTooltip';

interface EarnStakingRateTooltipProps {
    networkSymbol: NetworkSymbol;
    rateKind: StakingRateKind | null;
    rate: number | null;
    dataTestId?: string;
    typographyStyle?: TypographyStyle;
    withRateKind?: boolean;
}

export const EarnStakingRateTooltip = ({
    networkSymbol,
    rateKind,
    rate,
    dataTestId,
    typographyStyle = 'body-sm-strong',
    withRateKind = false,
}: EarnStakingRateTooltipProps) => {
    if (!rate) {
        return (
            <Text typographyStyle="body-sm">
                <Translation id="TR_EARN_NOT_AVAILABLE" />
            </Text>
        );
    }

    return (
        <Text
            typographyStyle={typographyStyle}
            intent="neutral"
            priority="primary"
            data-testid={dataTestId}
        >
            <StakingRateTooltip
                networkSymbol={networkSymbol}
                rateKind={rateKind}
                rate={rate}
                withRateKind={withRateKind}
            />
        </Text>
    );
};
