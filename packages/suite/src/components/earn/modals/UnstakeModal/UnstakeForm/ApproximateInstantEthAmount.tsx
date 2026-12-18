import { FormattedCryptoAmount } from '@suite/amount';
import { Row, Tooltip } from '@trezor/components';
import { BigNumber } from '@trezor/utils';

interface ApproximateInstantEthAmountProps {
    value: string | number;
    symbol: string;
}

const DEFAULT_MAX_DECIMAL_PLACES = 2;

export const ApproximateInstantEthAmount = ({
    value,
    symbol,
}: ApproximateInstantEthAmountProps) => {
    const hasDecimals = value.toString().includes('.');

    const displayValue = hasDecimals
        ? new BigNumber(value).toFixed(DEFAULT_MAX_DECIMAL_PLACES, BigNumber.ROUND_DOWN)
        : value;
    const amount = (
        <Row data-testid="@modal/staking/instant-eth-amount">
            ≈&nbsp;
            <FormattedCryptoAmount value={displayValue} networkSymbol={symbol} />
        </Row>
    );

    if (!hasDecimals) return amount;

    return (
        <Tooltip content={<FormattedCryptoAmount value={value} networkSymbol={symbol} />}>
            {amount}
        </Tooltip>
    );
};
