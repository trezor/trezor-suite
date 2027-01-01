import { Translation } from '@suite/intl';
import { type StakingRateKind } from '@suite-common/earn-staking-common';
import { useFormatters } from '@suite-common/formatters';
import { isApyAvailable } from '@suite-common/wallet-utils';
import { Column, Row, Text } from '@trezor/components';

type EarnRateHeadlineProps = {
    rate: number | null;
    rateKind: StakingRateKind;
    isUpTo?: boolean;
};

export const EarnRateHeadline = ({ rate, rateKind, isUpTo = false }: EarnRateHeadlineProps) => {
    const { PercentageFormatter } = useFormatters();

    if (rate === null || !isApyAvailable(rate)) {
        return (
            <Text typographyStyle="headline-sm" intent="neutral" priority="secondary">
                <Translation id="TR_EARN_N_A" />
            </Text>
        );
    }

    return (
        <Column alignItems="flex-start">
            {isUpTo && (
                <Text typographyStyle="body-xs" intent="neutral" priority="secondary">
                    <Translation id="TR_EARN_ASSET_RATE_UP_TO" />
                </Text>
            )}
            <Row gap={4} alignItems="baseline">
                <Text typographyStyle="headline-md" intent="brand">
                    {PercentageFormatter.format(rate, { withSymbol: true })}
                </Text>
                <Text typographyStyle="body-xs" intent="neutral" priority="secondary">
                    {rateKind.toUpperCase()}
                </Text>
            </Row>
        </Column>
    );
};
