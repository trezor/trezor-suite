import { type ReactElement } from 'react';
import { useSelector } from 'react-redux';

import { type NetworksRootState } from '@suite-common/networks';
import { type TokenAddress } from '@suite-common/tokens';
import {
    GroupedAccountsList,
    type GroupedAccountsListRow,
    type NativeAccountsRootState,
    type OnSelectAccount,
    selectFilteredDeviceAccountListRows,
} from '@suite-native/accounts';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AssetAccountsListRow } from './AssetAccountsListRow';

type AssetAccountsListProps = {
    networkSymbol: NetworkSymbol;
    contractAddress?: TokenAddress;
    isSendFlow?: boolean;
    searchValue?: string;
    onSelectAccount: OnSelectAccount;
    ListHeaderComponent?: ReactElement;
    ListEmptyComponent?: ReactElement;
    ListFooterComponent?: ReactElement;
};

export const AssetAccountsList = ({
    networkSymbol,
    contractAddress,
    isSendFlow = false,
    searchValue = '',
    onSelectAccount,
    ListHeaderComponent,
    ListEmptyComponent,
    ListFooterComponent,
}: AssetAccountsListProps) => {
    const networkFilter = [networkSymbol];
    const accountListRows = useSelector((state: NativeAccountsRootState & NetworksRootState) =>
        selectFilteredDeviceAccountListRows(
            state,
            searchValue,
            isSendFlow,
            networkFilter,
            contractAddress,
        ),
    );

    const renderRow = ({ accountKey }: GroupedAccountsListRow) => (
        <AssetAccountsListRow
            accountKey={accountKey}
            contractAddress={contractAddress}
            isSendFlow={isSendFlow}
            onSelectAccount={onSelectAccount}
        />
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
