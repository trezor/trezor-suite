import { type ReactNode } from 'react';

import { TotalBalanceHeadline } from '@suite/assets';
import { Column, Row, Skeleton, Text } from '@trezor/components';
import { type BigNumber } from '@trezor/utils';

import { WeekChange } from './WeekChange';
import { type MultichainTotals } from '../multichainAccounts/multichainAccountTypes';

type BalanceSummaryProps = {
    label: ReactNode;
    fiatValue: BigNumber | undefined;
    weekChange: MultichainTotals['weekChange'];
    weekChangePercent: MultichainTotals['weekChangePercent'];
    /** The balance is the page's main heading on Home. */
    isPageHeading?: boolean;
    isLoading?: boolean;
    isExact?: boolean;
    /** What the amount leaves unsaid, such as that accounts are still loading. */
    note?: ReactNode;
    'data-testid'?: string;
};

/** A label, the amount in the largest headline style and the 7-day change on the same line. */
export const BalanceSummary = ({
    label,
    fiatValue,
    weekChange,
    weekChangePercent,
    isPageHeading = false,
    isLoading = false,
    isExact,
    note,
    'data-testid': dataTest,
}: BalanceSummaryProps) => (
    <Column gap={4} alignItems="flex-start">
        <Text typographyStyle="body-md" color="contentSecondary">
            {label}
        </Text>
        {isLoading ? (
            <Skeleton width={260} height={56} borderRadius={12} />
        ) : (
            <Row gap={16} alignItems="baseline" flexWrap="wrap">
                <Text as={isPageHeading ? 'h1' : 'div'} margin={{ top: 0, bottom: 0 }}>
                    <TotalBalanceHeadline
                        fiatValue={fiatValue}
                        isExact={isExact}
                        data-testid={dataTest}
                    />
                </Text>
                <WeekChange
                    change={weekChange}
                    changePercent={weekChangePercent}
                    data-testid={dataTest === undefined ? undefined : `${dataTest}/week-change`}
                />
            </Row>
        )}
        {note}
    </Column>
);
