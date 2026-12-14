import { type ReactNode, useCallback, useEffect, useState } from 'react';

import { useNavigation } from '@react-navigation/native';

import {
    type AddCoinFlowType,
    type AssetParams,
    type CloseActionType,
} from '@suite-native/navigation';
import { type NetworkSymbol } from '@trezor/network-module-types';

import {
    type AccountRowBalanceScope,
    type NetworkFilterType,
    type OnSelectAccount,
} from '../types';
import { AccountsList } from './AccountsList/AccountsList';
import { AccountsListEmptyPlaceholder } from './AccountsList/AccountsListEmptyPlaceholder';
import { AccountsListFooter } from './AccountsListFooter';
import { SearchableAccountsListHeader } from './SearchableAccountsListHeader';

const EMPTY_NETWORKS_FILTER: NetworkSymbol[] = [];

const getRowBalanceScope = (
    isAssetPreselected: boolean,
    isSendFlow: boolean,
): AccountRowBalanceScope => {
    if (!isAssetPreselected) {
        return 'account';
    }

    return isSendFlow ? 'asset-without-staking' : 'asset-with-staking';
};

type AccountsListWithFilterProps = {
    onSelectAccount: OnSelectAccount;
    title: ReactNode;
    flowType?: AddCoinFlowType;
    networksFilter?: NetworkSymbol[];
    asset?: AssetParams;
    closeActionType?: CloseActionType;
    closeAction?: () => void;
    onAddAccount?: () => void;
    networkFilterType: NetworkFilterType;
    noHeaderPaddingTop?: boolean;
    children?: ReactNode;
};

export const AccountsListWithFilter = ({
    onSelectAccount,
    title,
    flowType,
    networksFilter = EMPTY_NETWORKS_FILTER,
    asset,
    closeActionType,
    closeAction,
    onAddAccount,
    networkFilterType,
    noHeaderPaddingTop,
    children,
}: AccountsListWithFilterProps) => {
    const isAssetPreselected = asset !== undefined;
    const isSendFlow = networkFilterType === 'send';
    const rowBalanceScope = getRowBalanceScope(isAssetPreselected, isSendFlow);
    const [searchValue, setSearchValue] = useState('');
    const [isSearchActive, setIsSearchActive] = useState(false);
    const [filteredNetworks, setFilteredNetworks] = useState<NetworkSymbol[]>(networksFilter);
    // A preselected asset hides the network filter, so its network is fixed rather than user state.
    const listNetworks = asset ? [asset.networkSymbol] : filteredNetworks;
    const networkFilter = {
        type: networkFilterType,
        filteredNetworks,
        setFilteredNetworks,
    };

    useEffect(() => {
        setFilteredNetworks(networksFilter);
    }, [networksFilter]);

    const navigation = useNavigation();

    // Clear search only when the user actually switches tabs, not when navigating to an
    // account (which pushes a root-stack screen and blurs the whole tab navigator).
    // The tab navigator's 'state' event fires on tab switches but NOT on root-stack pushes.
    useEffect(() => {
        const tabParent = navigation.getParent();
        if (!tabParent) return;

        let prevTabIndex = tabParent.getState()?.index;

        const unsubscribe = tabParent.addListener('state', () => {
            const currentTabIndex = tabParent.getState()?.index;
            if (currentTabIndex !== prevTabIndex) {
                prevTabIndex = currentTabIndex;
                setIsSearchActive(false);
            }
        });

        return () => unsubscribe();
    }, [navigation]);

    const handleSelectAccount: OnSelectAccount = useCallback(
        params => {
            onSelectAccount(params);
        },
        [onSelectAccount],
    );

    return (
        <>
            <SearchableAccountsListHeader
                title={title}
                onSearchInputChange={setSearchValue}
                isSearchActive={isSearchActive}
                onSearchActiveChange={setIsSearchActive}
                flowType={flowType}
                closeActionType={closeActionType}
                closeAction={closeAction}
                onAddAccount={onAddAccount}
                networkFilter={networkFilter}
                hideNetworkFilter={isAssetPreselected}
                noPaddingTop={noHeaderPaddingTop}
            />
            <AccountsList
                onSelectAccount={handleSelectAccount}
                searchValue={searchValue}
                networkFilter={listNetworks}
                isSendFlow={isSendFlow}
                rowBalanceScope={rowBalanceScope}
                tokenContract={asset?.tokenContract}
                ListHeaderComponent={<>{children}</>}
                ListEmptyComponent={
                    <AccountsListEmptyPlaceholder isFilterEmpty={!searchValue.length} />
                }
                ListFooterComponent={
                    isAssetPreselected ? undefined : (
                        <AccountsListFooter
                            networkFilterType={networkFilterType}
                            activeFilterCount={filteredNetworks.length}
                            onClearFilters={() => setFilteredNetworks([])}
                        />
                    )
                }
            />
        </>
    );
};
