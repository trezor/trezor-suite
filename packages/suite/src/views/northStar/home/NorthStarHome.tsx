import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { Column } from '@trezor/components';

import { useDiscovery } from '#src/hooks/suite/useDiscovery';
import { DashboardPromoBanner } from '#src/views/dashboard/DashboardPromoBanner/DashboardPromoBanner';

import { HomeAccounts } from './HomeAccounts';
import { HomeSingleAccount } from './HomeSingleAccount';
import { ActionButtons } from '../actions/ActionButtons';
import { BalanceSummary } from '../common/BalanceSummary';
import {
    type MultichainAccountsRootState,
    selectMultichainAccountIds,
    selectMultichainTotals,
} from '../multichainAccounts/multichainAccountSelectors';

type NorthStarHomeProps = {
    /** Notices Home shows whichever Home the user got, such as the quota banner. */
    notices?: ReactNode;
};

/**
 * Home of the North Star layout: the total balance straight on the page, the four actions, and
 * the accounts, each of which opens in place.
 */
export const NorthStarHome = ({ notices }: NorthStarHomeProps) => {
    const multichainAccountIds = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccountIds(state),
    );
    const totals = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainTotals(state),
    );
    const { isDiscoveryRunning } = useDiscovery();

    const [onlyAccountId] = multichainAccountIds;
    // Accounts show as discovery finds them; only the total waits for the first of them.
    const isTotalLoading = isDiscoveryRunning && multichainAccountIds.length === 0;

    return (
        <Column gap={32} alignItems="stretch" data-testid="@north-star/home">
            {notices}
            <Column gap={24} alignItems="flex-start">
                <BalanceSummary
                    label={<Translation id="TR_NS_TOTAL_BALANCE" />}
                    fiatValue={totals.fiatValue}
                    weekChange={totals.weekChange}
                    weekChangePercent={totals.weekChangePercent}
                    isLoading={isTotalLoading}
                    isPageHeading
                    data-testid="@north-star/home/total-balance"
                />
                <ActionButtons />
            </Column>
            <DashboardPromoBanner />
            {multichainAccountIds.length === 1 && onlyAccountId !== undefined ? (
                <HomeSingleAccount multichainAccountId={onlyAccountId} />
            ) : (
                <HomeAccounts multichainAccountIds={multichainAccountIds} />
            )}
        </Column>
    );
};
