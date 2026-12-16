import { type ReactNode, useState } from 'react';

import { type TokenAddress } from '@suite-common/tokens';
import {
    AccountsListEmptyPlaceholder,
    type OnSelectAccount,
    SearchableAccountsListHeader,
} from '@suite-native/accounts';
import { type CloseActionType } from '@suite-native/navigation';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AssetAccountsList } from './AssetAccountsList/AssetAccountsList';

type AssetAccountsListWithSearchProps = {
    title: ReactNode;
    networkSymbol: NetworkSymbol;
    contractAddress?: TokenAddress;
    isSendFlow?: boolean;
    onSelectAccount: OnSelectAccount;
    closeActionType?: CloseActionType;
    closeAction?: () => void;
    noHeaderPaddingTop?: boolean;
};

export const AssetAccountsListWithSearch = ({
    title,
    networkSymbol,
    contractAddress,
    isSendFlow = false,
    onSelectAccount,
    closeActionType,
    closeAction,
    noHeaderPaddingTop,
}: AssetAccountsListWithSearchProps) => {
    const [searchValue, setSearchValue] = useState('');
    const [isSearchActive, setIsSearchActive] = useState(false);

    return (
        <>
            <SearchableAccountsListHeader
                title={title}
                onSearchInputChange={setSearchValue}
                isSearchActive={isSearchActive}
                onSearchActiveChange={setIsSearchActive}
                closeActionType={closeActionType}
                closeAction={closeAction}
                noPaddingTop={noHeaderPaddingTop}
            />
            <AssetAccountsList
                networkSymbol={networkSymbol}
                contractAddress={contractAddress}
                isSendFlow={isSendFlow}
                searchValue={searchValue}
                onSelectAccount={onSelectAccount}
                ListEmptyComponent={
                    <AccountsListEmptyPlaceholder isFilterEmpty={!searchValue.length} />
                }
            />
        </>
    );
};
