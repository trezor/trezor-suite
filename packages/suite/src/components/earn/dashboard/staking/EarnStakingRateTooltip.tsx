import { Translation } from '@suite/intl';
import { type StakingRateKind } from '@suite-common/earn-staking-common';
import { type NetworkSymbol } from '@suite-common/wallet-config';
import { Text } from '@trezor/components';
import { type TypographyStyle } from '@trezor/theme';

import { ApyValue } from '#src/components/earn/common/ApyValue';

import { StakingRateTooltip } from '../../staking/StakingRateTooltip';

interface EarnStakingRateTooltipProps {
    networkSymbol: NetworkSymbol;
    rateKind: StakingRateKind | null;
    rate: number | null;
    dataTestId?: string;
    typographyStyle?: TypographyStyle;
}

export const EarnStakingRateTooltip = ({
    networkSymbol,
    rateKind,
    rate,
    dataTestId,
    typographyStyle = 'body-sm-strong',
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
            <StakingRateTooltip networkSymbol={networkSymbol} rateKind={rateKind} rate={rate}>
                <ApyValue apy={rate} />
            </StakingRateTooltip>
        </Text>
    );
};
