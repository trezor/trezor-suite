import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { selectDeviceStaticSessionId, selectSelectedDeviceLabelOrName } from '@suite-common/device';
import {
    selectAllSuccessfulAccountsToList,
    selectHasRunningDiscovery,
} from '@suite-common/wallet-core';
import { Column, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { type TransactionFilter } from '#src/utils/wallet/transactionFilters';
import { MultiAccountTransactionList } from '#src/views/wallet/transactions/TransactionList/MultiAccountTransactionList';

import { TransactionSidePanelSelection } from './TransactionSidePanelSelection';
import { getHistoryExportName } from './historyExportName';
import { OwnAccountMoveRows } from '../move/OwnAccountMoveRows';
import {
    type MultichainAccountsRootState,
    selectMultichainAccounts,
} from '../multichainAccounts/multichainAccountSelectors';
import { type MultichainAccount } from '../multichainAccounts/multichainAccountTypes';
import { useSidePanel } from '../sidePanel/useSidePanel';
import { northStarActions, selectHistoryAccountPreset } from '../state/northStarSlice';
import { WalletStatusLines } from '../status/WalletStatusLines';

const toAccountFilter = (account: MultichainAccount | undefined): TransactionFilter[] => {
    const [firstAccountKey] = account?.accountKeys ?? [];

    return account === undefined || firstAccountKey === undefined
        ? []
        : [{ kind: 'account', accountKey: firstAccountKey, groupAccountKeys: account.accountKeys }];
};

/**
 * History of the whole wallet. The list, its search and its filters are Suite's own; what changes
 * is that a transaction opens in the side panel, and that the Account filter offers multi-chain
 * accounts.
 */
export const NorthStarHistory = () => {
    const multichainAccounts = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccounts(state),
    );
    const networkAccounts = useSelector(selectAllSuccessfulAccountsToList);
    const deviceState = useSelector(selectDeviceStaticSessionId);
    const deviceLabel = useSelector(selectSelectedDeviceLabelOrName);
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);
    const accountPreset = useSelector(selectHistoryAccountPreset);
    const { dispatch } = useServices(injectDispatch);
    const { sidePanel, closeSidePanel } = useSidePanel();

    // "See all" on an account page asks for that account's history. The request is used by the
    // page it opens and dropped when that page is left, so later visits start unfiltered again.
    const [initialFilters] = useState(() =>
        toAccountFilter(multichainAccounts.find(({ id }) => id === accountPreset)),
    );

    useEffect(
        () => () => {
            dispatch(northStarActions.setHistoryAccountPreset(null));
        },
        [dispatch],
    );

    // A move is one row while both of its sides are in the list. Under an account filter only
    // that account's side is, so its row has to stay.
    const [filters, setFilters] = useState(initialFilters);
    const filteredAccountKeys = filters.flatMap(filter =>
        filter.kind === 'account' ? (filter.groupAccountKeys ?? [filter.accountKey]) : [],
    );

    const listedAccountKeys = new Set(multichainAccounts.flatMap(({ accountKeys }) => accountKeys));
    const accounts = networkAccounts.filter(({ key }) => listedAccountKeys.has(key));

    const isAccountNamed = multichainAccounts.length > 1;

    const listedMoveAccountKeys =
        filteredAccountKeys.length > 0 ? filteredAccountKeys : accounts.map(({ key }) => key);

    return (
        <Column gap={24} alignItems="stretch" data-testid="@north-star/history">
            <Text as="h1" typographyStyle="headline-md" margin={{ top: 0, bottom: 0 }}>
                <Translation id="TR_NS_HISTORY" />
            </Text>
            <WalletStatusLines />
            <OwnAccountMoveRows
                listedAccountKeys={listedMoveAccountKeys}
                isAccountNamed={isAccountNamed}
            >
                <TransactionSidePanelSelection>
                    <MultiAccountTransactionList
                        key={deviceState}
                        accounts={accounts}
                        accountGroups={multichainAccounts}
                        // With one account there is nothing to tell apart.
                        isAccountShown={isAccountNamed}
                        initialFilters={initialFilters}
                        onFiltersChange={setFilters}
                        // Rows in a changed list are not the rows the open transaction came from.
                        onSearchChange={() => {
                            if (sidePanel?.kind === 'transaction') {
                                closeSidePanel();
                            }
                        }}
                        isExportable
                        exportName={getHistoryExportName({
                            walletName: deviceLabel,
                            filters,
                            multichainAccounts,
                        })}
                        areAccountsLoading={isDiscoveryRunning}
                        data-testid="@wallet/history/transaction-list"
                    />
                </TransactionSidePanelSelection>
            </OwnAccountMoveRows>
        </Column>
    );
};
