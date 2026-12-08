import { type ReactNode, useCallback, useEffect, useState } from 'react';

import { useNavigation } from '@react-navigation/native';

import { type TokenAddress } from '@suite-common/tokens';
import { type AddCoinFlowType, type CloseActionType } from '@suite-native/navigation';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { type HiddenAccountsMode } from '../selectors';
import { type NetworkFilterType, type OnSelectAccount } from '../types';
import { AccountsList } from './AccountsList/AccountsList';
import { AccountsListEmptyPlaceholder } from './AccountsList/AccountsListEmptyPlaceholder';
import { AccountsListFooter } from './AccountsListFooter';
import { HiddenAccountsToggleButton } from './HiddenAccountsToggleButton';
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
    /** Lets the user reveal hidden accounts; pickers leave them out without this. */
    canShowHiddenAccounts?: boolean;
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
    canShowHiddenAccounts = false,
    children,
}: AccountsListWithFilterProps) => {
    const [searchValue, setSearchValue] = useState('');
    const [areHiddenAccountsShown, setAreHiddenAccountsShown] = useState(false);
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

    const isFiltering = searchValue.length > 0 || filteredNetworks.length > 0;
    const getHiddenAccountsMode = (): HiddenAccountsMode => {
        if (!canShowHiddenAccounts) return 'pickable';

        // A search or network filter looks through hidden accounts too.
        return areHiddenAccountsShown || isFiltering ? 'included' : 'excluded';
    };

    const hiddenAccountsMode = getHiddenAccountsMode();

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
                hideNetworkFilter={hideNetworkFilter}
                noPaddingTop={noHeaderPaddingTop}
            />
            <AccountsList
                onSelectAccount={handleSelectAccount}
                searchValue={searchValue}
                networkFilter={filteredNetworks}
                isSendFlow={networkFilterType === 'send'}
                tokenContract={tokenContract}
                hiddenAccountsMode={hiddenAccountsMode}
                ListHeaderComponent={<>{children}</>}
                ListEmptyComponent={
                    <AccountsListEmptyPlaceholder
                        isFilterEmpty={!searchValue.length}
                        areHiddenAccountsExcluded={hiddenAccountsMode === 'excluded'}
                    />
                }
                ListFooterComponent={
                    <>
                        {!hideNetworkFilter && (
                            <AccountsListFooter
                                networkFilterType={networkFilterType}
                                activeFilterCount={filteredNetworks.length}
                                onClearFilters={() => setFilteredNetworks([])}
                            />
                        )}
                        {/* While filtering, the toggle could not collapse the matches. */}
                        {canShowHiddenAccounts && !isFiltering && (
                            <HiddenAccountsToggleButton
                                areHiddenAccountsShown={areHiddenAccountsShown}
                                onToggle={() => setAreHiddenAccountsShown(isShown => !isShown)}
                            />
                        )}
                    </>
                }
            />
        </>
    );
};
