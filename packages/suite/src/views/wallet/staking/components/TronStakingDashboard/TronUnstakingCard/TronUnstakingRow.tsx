import { Column, type Padding, Table, Text } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { BaseCurrencyValue } from '#src/components/suite/BaseCurrencyValue';
import { CountdownTimer } from '#src/components/suite/CountdownTimer';
import { FormattedCryptoAmount } from '#src/components/suite/FormattedCryptoAmount';

const CELL_PADDING = { vertical: 12, horizontal: 20 } satisfies Padding;

type TronUnstakingRowProps = {
    index: number;
    amount: string;
    availableAt: number | null;
    symbol: NetworkSymbol;
};

export const TronUnstakingRow = ({ index, amount, availableAt, symbol }: TronUnstakingRowProps) => {
    const testIdPrefix = `@staking/tron-unstaking-card/row-${index}`;

    return (
        <Table.Row data-testid={testIdPrefix}>
            <Table.Cell padding={CELL_PADDING}>
                {availableAt !== null && (
                    <Text
                        typographyStyle="body-sm"
                        intent="neutral"
                        priority="secondary"
                        textWrap="nowrap"
                        data-testid={`${testIdPrefix}/time-left`}
                    >
                        <CountdownTimer
                            deadline={availableAt}
                            message="TR_EARN_TRON_UNSTAKING_READY_IN"
                            minUnit="hour"
                            minUnitValue={1}
                            unitDisplay="long"
                            isApproximate
                        />
                    </Text>
                )}
            </Table.Cell>

            <Table.Cell align="end" padding={CELL_PADDING}>
                <Column alignItems="flex-end">
                    <Text
                        typographyStyle="body-md-strong"
                        textWrap="nowrap"
                        data-testid={`${testIdPrefix}/amount`}
                    >
                        <FormattedCryptoAmount value={amount} networkSymbol={symbol} />
                    </Text>

                    <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                        <BaseCurrencyValue
                            amount={amount}
                            symbol={symbol}
                            showApproximationIndicator
                        />
                    </Text>
                </Column>
            </Table.Cell>
        </Table.Row>
    );
};
