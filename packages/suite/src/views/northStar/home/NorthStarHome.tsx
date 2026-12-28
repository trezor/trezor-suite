import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { Column } from '@trezor/components';

import { DashboardPromoBanner } from '#src/views/dashboard/DashboardPromoBanner/DashboardPromoBanner';

import { HomeAccounts } from './HomeAccounts';
import { HomeSingleAccount } from './HomeSingleAccount';
import { NewAccountButton } from './NewAccountButton';
import { ActionButtons } from '../actions/ActionButtons';
import { BalanceSummary } from '../common/BalanceSummary';
import {
    type MultichainAccountsRootState,
    selectMultichainAccountIds,
    selectMultichainAccounts,
    selectMultichainTotals,
} from '../multichainAccounts/multichainAccountSelectors';
import { BalanceStatusNote } from '../status/BalanceStatusNote';
import { EmptyWalletState } from '../status/EmptyWalletState';
import { WalletStatusLines } from '../status/WalletStatusLines';
import { useWalletStatus } from '../status/useWalletStatus';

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
    const holdsNothing = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccounts(state).every(({ assets }) => assets.length === 0),
    );
    const status = useWalletStatus();

    const [onlyAccountId] = multichainAccountIds;
    const hasAccounts = multichainAccountIds.length > 0;
    // Accounts show as discovery finds them; only the total waits for the first of them.
    const isTotalLoading = status.isDiscoveryRunning && !hasAccounts;
    // Only a wallet Suite has finished looking through is known to be empty.
    const isWalletEmpty = holdsNothing && !status.isDiscoveryRunning && !status.hasDiscoveryError;

    return (
        <Column gap={32} alignItems="stretch" data-testid="@north-star/home">
            {notices}
            <WalletStatusLines />
            <Column gap={24} alignItems="flex-start">
                <BalanceSummary
                    label={<Translation id="TR_NS_TOTAL_BALANCE" />}
                    fiatValue={totals.fiatValue}
                    weekChange={totals.weekChange}
                    weekChangePercent={totals.weekChangePercent}
                    isLoading={isTotalLoading}
                    isPageHeading
                    // While the placeholder stands in for the total there is nothing to qualify.
                    note={isTotalLoading ? undefined : <BalanceStatusNote status={status} />}
                    data-testid="@north-star/home/total-balance"
                />
                <ActionButtons />
            </Column>
            <DashboardPromoBanner />
            {isWalletEmpty && (
                <EmptyWalletState
                    action={multichainAccountIds.length === 1 ? <NewAccountButton /> : undefined}
                />
            )}
            {/* One empty account has nothing to list; the first steps above stand in for it. */}
            {multichainAccountIds.length === 1 && onlyAccountId !== undefined
                ? !isWalletEmpty && <HomeSingleAccount multichainAccountId={onlyAccountId} />
                : hasAccounts && <HomeAccounts multichainAccountIds={multichainAccountIds} />}
        </Column>
    );
};
