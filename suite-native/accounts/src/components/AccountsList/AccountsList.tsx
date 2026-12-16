import { type ReactElement } from 'react';
import { useSelector } from 'react-redux';

import { type NetworksRootState } from '@suite-common/networks';
import { type Account } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AccountsListBase } from './AccountsListBase';
import { AccountsListItem } from './AccountsListItem';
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

    const renderAccountItem = (account: Account) => (
        <AccountsListItem account={account} onPress={onSelectAccount} />
    );

    return (
        <AccountsListBase
            rows={accountListRows}
            renderAccountItem={renderAccountItem}
            ListHeaderComponent={ListHeaderComponent}
            ListEmptyComponent={ListEmptyComponent}
            ListFooterComponent={ListFooterComponent}
        />
    );
};
