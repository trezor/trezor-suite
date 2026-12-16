import { type ReactNode, useState } from 'react';

import { type TokenAddress } from '@suite-common/tokens';
import {
    AccountsList,
    AccountsListEmptyPlaceholder,
    AssetAccountListItem,
    type OnSelectAccount,
    SearchableAccountsListHeader,
} from '@suite-native/accounts';
import { type NetworkSymbol } from '@trezor/network-module-types';

type SendAssetAccountsListProps = {
    title: ReactNode;
    networkSymbol: NetworkSymbol;
    tokenContract?: TokenAddress;
    onSelectAccount: OnSelectAccount;
    closeAction: () => void;
};

export const SendAssetAccountsList = ({
    title,
    networkSymbol,
    tokenContract,
    onSelectAccount,
    closeAction,
}: SendAssetAccountsListProps) => {
    const [searchValue, setSearchValue] = useState('');
    const [isSearchActive, setIsSearchActive] = useState(false);

    return (
        <>
            <SearchableAccountsListHeader
                title={title}
                onSearchInputChange={setSearchValue}
                isSearchActive={isSearchActive}
                onSearchActiveChange={setIsSearchActive}
                closeActionType="close"
                closeAction={closeAction}
            />
            <AccountsList
                searchValue={searchValue}
                networkFilter={[networkSymbol]}
                isSendFlow
                tokenContract={tokenContract}
                renderAccountItem={account => (
                    <AssetAccountListItem
                        account={account}
                        contractAddress={tokenContract}
                        shouldExcludeStaking
                        onPress={onSelectAccount}
                    />
                )}
                ListEmptyComponent={
                    <AccountsListEmptyPlaceholder isFilterEmpty={!searchValue.length} />
                }
            />
        </>
    );
};
