import { Translation } from '@suite/intl';
import { type StakingRateKind } from '@suite-common/earn-staking-common';
import { Card, Column, Icon, Paragraph } from '@trezor/components';
import { PercentIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { ApyValue } from '#src/components/earn/common/ApyValue';
import { StakingRateTooltip } from '#src/components/earn/staking/StakingRateTooltip';

interface RateCardProps {
    networkSymbol: NetworkSymbol;
    rate: number | null;
    rateKind: StakingRateKind | null;
    isNotEarning?: boolean;
}

export const RateCard = ({ networkSymbol, rate, rateKind, isNotEarning }: RateCardProps) => (
    <Card paddingType="small" flex="1">
        <Column alignItems="flex-start" flex="1" gap={20}>
            <Icon as={PercentIcon} intent="neutral" priority="secondary" />

            <Column margin={{ top: 'auto' }}>
                <Paragraph typographyStyle="headline-md">
                    <StakingRateTooltip
                        networkSymbol={networkSymbol}
                        rate={isNotEarning ? null : rate}
                        rateKind={rateKind}
                    >
                        <ApyValue apy={rate} isNotEarning={isNotEarning} />
                    </StakingRateTooltip>
                </Paragraph>
                <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                    <Translation id="TR_STAKE_APY" />
                </Paragraph>
            </Column>
        </Column>
    </Card>
);
