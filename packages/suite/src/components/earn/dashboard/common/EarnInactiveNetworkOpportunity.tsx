import { type ReactNode } from 'react';

import { type StakingRateKind } from '@suite-common/earn-staking-common';
import { type DeviceKey } from '@suite-common/suite-types';
import { Card, Column, Paragraph, Row, Table } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { EarnAccountCell } from './EarnAccountCell';
import { EarnActivateButton } from './EarnActivateButton';
import { EarnStakingRateTooltip } from '../staking/EarnStakingRateTooltip';

type EarnInactiveNetworkOpportunityProps = {
    symbol: NetworkSymbol;
    rate: number | null;
    rateKind: StakingRateKind | null;
    note?: ReactNode;
    isCardLayout: boolean;
    deviceKey: DeviceKey | undefined;
};

export const EarnInactiveNetworkOpportunity = ({
    symbol,
    rate,
    rateKind,
    note,
    isCardLayout,
    deviceKey,
}: EarnInactiveNetworkOpportunityProps) => {
    const noteParagraph = note && (
        <Paragraph typographyStyle="body-sm" intent="neutral">
            {note}
        </Paragraph>
    );

    const rowTestId = `@earn/dashboard/activate-row/${symbol}`;

    if (isCardLayout) {
        return (
            <Card paddingType="small" data-testid={rowTestId}>
                <Column gap={12} width="100%">
                    <Row justifyContent="space-between" alignItems="flex-start">
                        <EarnAccountCell symbol={symbol} />

                        <EarnStakingRateTooltip
                            networkSymbol={symbol}
                            rateKind={rateKind}
                            rate={rate}
                            dataTestId="@earn/dashboard/staking-rate"
                        />
                    </Row>

                    {noteParagraph}

                    <Row>
                        <EarnActivateButton symbol={symbol} deviceKey={deviceKey} />
                    </Row>
                </Column>
            </Card>
        );
    }

    return (
        <Table.Row data-testid={rowTestId}>
            <Table.Cell>
                <EarnAccountCell symbol={symbol} />
            </Table.Cell>

            <Table.Cell>
                <EarnStakingRateTooltip
                    networkSymbol={symbol}
                    rateKind={rateKind}
                    rate={rate}
                    dataTestId="@earn/dashboard/staking-rate"
                />
            </Table.Cell>

            <Table.Cell colSpan={2}>{noteParagraph}</Table.Cell>

            <Table.Cell align="end">
                <EarnActivateButton symbol={symbol} deviceKey={deviceKey} />
            </Table.Cell>
        </Table.Row>
    );
};
