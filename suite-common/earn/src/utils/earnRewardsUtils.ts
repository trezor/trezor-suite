import { BigNumber } from '@trezor/utils';

const DAYS_IN_YEAR = 365;

export type EstimateEarnRewardsParams = {
    /** A decimal string in the main unit, as the formatters take it. */
    amount: string;
    /** The yearly rate in percent; `null` when the staking product or the vault has no rate. */
    rate: number | null;
    days?: number;
};

/**
 * The rewards an amount earns over the given days at a yearly rate that compounds daily,
 * `amount × ((1 + rate / 100) ^ (days / 365) − 1)`, as an unrounded decimal string in the main
 * unit. Answers `'0'` without a rate. Staking products and yield vaults estimate alike.
 */
export const estimateEarnRewards = ({
    amount,
    rate,
    days = DAYS_IN_YEAR,
}: EstimateEarnRewardsParams): string => {
    if (rate === null) return '0';

    const factor =
        days === DAYS_IN_YEAR
            ? new BigNumber(rate).div(100)
            : Math.pow(1 + rate / 100, days / DAYS_IN_YEAR) - 1;

    return new BigNumber(amount).multipliedBy(factor).toString();
};
