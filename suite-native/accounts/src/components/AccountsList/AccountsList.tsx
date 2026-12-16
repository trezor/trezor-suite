import { type ReactElement } from 'react';
import { useSelector } from 'react-redux';

import { type NetworksRootState } from '@suite-common/networks';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AccountsListRow } from './AccountsListRow';
import { GroupedAccountsList, type GroupedAccountsListRow } from './GroupedAccountsList';
import { type NativeAccountsRootState, selectFilteredDeviceAccountListRows } from '../../selectors';
import { type OnSelectAccount } from '../../types';

const DEFAULT_NETWORK_FILTER: NetworkSymbol[] = [];

type AccountsListProps = {
    onSelectAccount: OnSelectAccount;
    searchValue?: string;
    isSendFlow?: boolean;
    networkFilter?: NetworkSymbol[];
    ListHeaderComponent?: ReactElement;
    ListEmptyComponent?: ReactElement;
    ListFooterComponent?: ReactElement;
};

export const AccountsList = ({
    onSelectAccount,
    searchValue = '',
    isSendFlow = false,
    networkFilter = DEFAULT_NETWORK_FILTER,
    ListHeaderComponent,
    ListEmptyComponent,
    ListFooterComponent,
}: AccountsListProps) => {
    const accountListRows = useSelector((state: NativeAccountsRootState & NetworksRootState) =>
        selectFilteredDeviceAccountListRows(state, searchValue, isSendFlow, networkFilter),
    );

    const renderRow = ({ accountKey }: GroupedAccountsListRow) => (
        <AccountsListRow accountKey={accountKey} onSelectAccount={onSelectAccount} />
    );

    return (
        <GroupedAccountsList
            rows={accountListRows}
            renderRow={renderRow}
            ListHeaderComponent={ListHeaderComponent}
            ListEmptyComponent={ListEmptyComponent}
            ListFooterComponent={ListFooterComponent}
        />
    );
};
