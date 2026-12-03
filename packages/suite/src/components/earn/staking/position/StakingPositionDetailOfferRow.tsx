import { type ReactNode } from 'react';

import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Column, IconCircle, Row, Text } from '@trezor/components';
import { TrendUpIcon } from '@trezor/icons';

type StakingPositionDetailOfferRowProps = {
    title: ReactNode;
    description: ReactNode;
    /** The yearly gain in fiat, left out without a fiat rate. */
    fiatGain: ReactNode | null;
    cryptoGain: ReactNode;
    'data-testid'?: string;
};

// The bottom row of the balance card that offers what staking would add in a year.
export const StakingPositionDetailOfferRow = ({
    title,
    description,
    fiatGain,
    cryptoGain,
    'data-testid': dataTestId,
}: StakingPositionDetailOfferRowProps) => (
    <Row
        padding={{ horizontal: 20, vertical: 12 }}
        gap={12}
        alignItems="center"
        data-testid={dataTestId}
    >
        <IconCircle icon={TrendUpIcon} intent="brand" size={24} />

        <Row flex="1" alignItems="center" justifyContent="space-between" gap={12}>
            <Column>
                <Text typographyStyle="body-sm-strong">{title}</Text>

                <Text typographyStyle="body-xs" intent="neutral" priority="secondary">
                    <HiddenPlaceholder>{description}</HiddenPlaceholder>
                </Text>
            </Column>

            <Column alignItems="flex-end">
                {fiatGain !== null && (
                    <Text typographyStyle="body-sm-strong" intent="brand">
                        <HiddenPlaceholder>{fiatGain}</HiddenPlaceholder>
                    </Text>
                )}

                <Text typographyStyle="body-xs" intent="neutral" priority="secondary">
                    <HiddenPlaceholder>{cryptoGain}</HiddenPlaceholder>
                </Text>
            </Column>
        </Row>
    </Row>
);
