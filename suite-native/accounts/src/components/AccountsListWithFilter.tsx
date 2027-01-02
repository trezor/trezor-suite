import { type ReactNode, useCallback, useEffect, useState } from 'react';

import { useNavigation } from '@react-navigation/native';

import { type TokenAddress } from '@suite-common/tokens';
import {
    type AddCoinFlowType,
    type CloseActionType,
    useHasSideBarLayout,
    useScreenFloatingInsets,
} from '@suite-native/navigation';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { type NetworkFilterType, type OnSelectAccount } from '../types';
import { AccountsList } from './AccountsList/AccountsList';
import { AccountsListEmptyPlaceholder } from './AccountsList/AccountsListEmptyPlaceholder';
import { AccountsListFooter } from './AccountsListFooter';
import { SearchableAccountsListHeader } from './SearchableAccountsListHeader';

const EMPTY_NETWORKS_FILTER: NetworkSymbol[] = [];

type AccountsListWithFilterProps = {
    onSelectAccount: OnSelectAccount;
    title: ReactNode;
    flowType?: AddCoinFlowType;
    networksFilter?: NetworkSymbol[];
    tokenContract?: TokenAddress;
    closeActionType?: CloseActionType;
    closeAction?: () => void;
    onAddAccount?: () => void;
    networkFilterType: NetworkFilterType;
    hideNetworkFilter?: boolean;
    noHeaderPaddingTop?: boolean;
    hasSectionHeaderWithSideBar?: boolean;
    children?: ReactNode;
};

export const AccountsListWithFilter = ({
    onSelectAccount,
    title,
    flowType,
    networksFilter = EMPTY_NETWORKS_FILTER,
    tokenContract,
    closeActionType,
    closeAction,
    onAddAccount,
    networkFilterType,
    hideNetworkFilter = false,
    noHeaderPaddingTop,
    hasSectionHeaderWithSideBar = false,
    children,
}: AccountsListWithFilterProps) => {
    const hasSideBarLayout = useHasSideBarLayout();
    const { top: topInset } = useScreenFloatingInsets();
    const [searchValue, setSearchValue] = useState('');
    const [isSearchActive, setIsSearchActive] = useState(false);
    const [filteredNetworks, setFilteredNetworks] = useState<NetworkSymbol[]>(networksFilter);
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

    // Keep an active search reachable even when the list is scrolled past its title.
    const isSectionHeader = hasSideBarLayout && hasSectionHeaderWithSideBar && !isSearchActive;
    const header = (
        <SearchableAccountsListHeader
            title={title}
            isSectionHeader={isSectionHeader}
            onSearchInputChange={setSearchValue}
            isSearchActive={isSearchActive}
            onSearchActiveChange={setIsSearchActive}
            flowType={flowType}
            closeActionType={closeActionType}
            closeAction={closeAction}
            onAddAccount={onAddAccount}
            networkFilter={networkFilter}
            hideNetworkFilter={hideNetworkFilter}
            noPaddingTop={noHeaderPaddingTop}
        />
    );

    return (
        <>
            {!isSectionHeader && header}
            <AccountsList
                onSelectAccount={handleSelectAccount}
                topInset={isSectionHeader ? topInset : 0}
                searchValue={searchValue}
                networkFilter={filteredNetworks}
                isSendFlow={networkFilterType === 'send'}
                tokenContract={tokenContract}
                ListHeaderComponent={
                    <>
                        {isSectionHeader && header}
                        {children}
                    </>
                }
                ListEmptyComponent={
                    <AccountsListEmptyPlaceholder isFilterEmpty={!searchValue.length} />
                }
                ListFooterComponent={
                    hideNetworkFilter ? undefined : (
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
