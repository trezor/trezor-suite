import { useShouldRedactNumbers } from '@suite-common/discreet-mode';
import { useFormatters } from '@suite-common/formatters';
import { type TokenSymbol } from '@suite-common/tokens';

type EarnYieldClaimRewardAmountProps = {
    value: string;
    symbol: TokenSymbol;
    decimals: number;
    isLessThanMinimum?: boolean;
};

/** Expects a `HiddenPlaceholder` upstream. */
export const EarnYieldClaimRewardAmount = ({
    value,
    symbol,
    decimals,
    isLessThanMinimum = false,
}: EarnYieldClaimRewardAmountProps) => {
    const { CryptoAmountFormatter } = useFormatters();
    const shouldRedactNumbers = useShouldRedactNumbers();

    return (
        <>
            {/* The sign alone would tell that the hidden amount is negligible. */}
            {isLessThanMinimum && !shouldRedactNumbers && '<'}
            <CryptoAmountFormatter
                value={value}
                symbol={symbol}
                isBalance
                maxDisplayedDecimals={decimals}
                isEllipsisAppended={false}
            />
        </>
    );
};
