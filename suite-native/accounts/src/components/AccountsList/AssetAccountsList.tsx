import { type ReactElement } from 'react';
import { useSelector } from 'react-redux';

import { type NetworksRootState } from '@suite-common/networks';
import { type TokenAddress } from '@suite-common/tokens';
import { type Account } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AccountsListBase } from './AccountsListBase';
import { AssetAccountListItem } from './AssetAccountListItem';
import { type NativeAccountsRootState, selectFilteredDeviceAccountListRows } from '../../selectors';
import { type OnSelectAccount } from '../../types';

type AssetAccountsListProps = {
    networkSymbol: NetworkSymbol;
    contractAddress?: TokenAddress;
    onSelectAccount: OnSelectAccount;
    searchValue?: string;
    isSendFlow?: boolean;
    ListEmptyComponent?: ReactElement;
};

/**
 * The accounts of one already chosen asset, each row showing only that asset's balance. In the
 * send flow it keeps only the accounts able to send the asset and leaves staked amounts out,
 * since they cannot be sent.
 */
export const AssetAccountsList = ({
    networkSymbol,
    contractAddress,
    onSelectAccount,
    searchValue = '',
    isSendFlow = false,
    ListEmptyComponent,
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

    const renderAccountItem = (account: Account) => (
        <AssetAccountListItem
            account={account}
            contractAddress={contractAddress}
            shouldExcludeStaking={isSendFlow}
            onPress={onSelectAccount}
        />
    );

    return (
        <AccountsListBase
            rows={accountListRows}
            renderAccountItem={renderAccountItem}
            ListEmptyComponent={ListEmptyComponent}
        />
    );
};
