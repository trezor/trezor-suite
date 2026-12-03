import { type NetworkSymbol } from '@suite-common/networks';
import { selectFiatFromCryptoValue } from '@suite-common/wallet-core';
import { type Padding, Table, Text } from '@trezor/components';

import { CountdownTimer } from '#src/components/suite/CountdownTimer';
import { useSelector } from '#src/hooks/suite/useSelector';

import { StakingPositionAmount } from '../../StakingPositionAmount';

const CELL_PADDING = { vertical: 12, horizontal: 20 } satisfies Padding;

type TronUnstakingCardRowProps = {
    index: number;
    amount: string;
    availableAt: number | null;
    symbol: NetworkSymbol;
};

export const TronUnstakingCardRow = ({
    index,
    amount,
    availableAt,
    symbol,
}: TronUnstakingCardRowProps) => {
    const fiatAmount = useSelector(state => selectFiatFromCryptoValue(state, amount, symbol));

    const testIdPrefix = `@earn/staking-position/tron-unstaking-card/row-${index}`;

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
                <span data-testid={`${testIdPrefix}/amount`}>
                    <StakingPositionAmount
                        cryptoAmount={amount}
                        fiatAmount={fiatAmount}
                        symbol={symbol}
                    />
                </span>
            </Table.Cell>
        </Table.Row>
    );
};
