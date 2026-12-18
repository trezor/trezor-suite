import { type ReactNode } from 'react';

import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Column, IconCircle, Row, Text } from '@trezor/components';
import { TrendUpIcon } from '@trezor/icons';

type StakingPositionDetailOfferRowProps = {
    title: ReactNode;
    description: ReactNode;
    /** The figure of the offer, left out without one, as a fiat gain without a rate. */
    value: ReactNode | null;
    /** A gain reads as brand; a condition, as the minimum stake, as neutral. */
    valueIntent?: 'brand' | 'neutral';
    valueDescription: ReactNode;
    visibility?: 'confidential' | 'public';
    'data-testid'?: string;
};

type FigureProps = {
    visibility: 'confidential' | 'public';
    children: ReactNode;
};

const Figure = ({ visibility, children }: FigureProps) =>
    visibility === 'public' ? children : <HiddenPlaceholder>{children}</HiddenPlaceholder>;

// The bottom row of the balance card that offers to stake: what it would add in a year, or what
// it takes at the least.
export const StakingPositionDetailOfferRow = ({
    title,
    description,
    value,
    valueIntent = 'brand',
    valueDescription,
    visibility = 'confidential',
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
                    <Figure visibility={visibility}>{description}</Figure>
                </Text>
            </Column>

            <Column alignItems="flex-end">
                {value !== null && (
                    <Text typographyStyle="body-sm-strong" intent={valueIntent}>
                        <Figure visibility={visibility}>{value}</Figure>
                    </Text>
                )}

                <Text typographyStyle="body-xs" intent="neutral" priority="secondary">
                    <Figure visibility={visibility}>{valueDescription}</Figure>
                </Text>
            </Column>
        </Row>
    </Row>
);
