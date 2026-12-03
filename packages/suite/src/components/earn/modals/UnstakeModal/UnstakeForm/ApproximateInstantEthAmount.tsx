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

    if (!hasDecimals) {
        return (
            <Row>
                ≈&nbsp;
                <FormattedCryptoAmount value={value} networkSymbol={symbol} />
            </Row>
        );
    }

    const trimmedAmount = new BigNumber(value).toFixed(DEFAULT_MAX_DECIMAL_PLACES, 1);

    return (
        <Tooltip content={<FormattedCryptoAmount value={value} networkSymbol={symbol} />}>
            <Row>
                ≈&nbsp;
                <FormattedCryptoAmount value={trimmedAmount} networkSymbol={symbol} />
            </Row>
        </Tooltip>
    );
};
