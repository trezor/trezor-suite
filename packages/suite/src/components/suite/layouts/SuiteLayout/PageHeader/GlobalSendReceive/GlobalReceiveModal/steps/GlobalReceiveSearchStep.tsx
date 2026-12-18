import { type ReactNode, useRef } from 'react';
import { useSelector } from 'react-redux';

import { injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import {
    type ReceiveEntryInteractionAction,
    events as sharedEvents,
} from '@suite-common/analytics';
import { selectHasBitcoinOnlyFirmware } from '@suite-common/device';
import {
    type GlobalReceiveAssetCatalogStatus,
    type GlobalReceiveAssetSections,
} from '@suite-common/receive';
import { type TradingAssetOption } from '@suite-common/trading';
import { type Account } from '@suite-common/wallet-types';
import { Column, Link, Modal, SubTabs } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';
import { HOW_TO_CHOOSE_RIGHT_NETWORK_URL } from '@trezor/urls';

import { globalSendReceiveFiltersActions } from '#src/slices/wallet/globalSendReceiveFilters';

import { GlobalSendReceiveAssetSearch } from '../../GlobalSendReceiveAssetSearch/GlobalSendReceiveAssetSearch';
import { GLOBAL_RECEIVE_MODAL_HEIGHT } from '../constants';
import { type GlobalReceiveTab } from '../types';
import { GlobalReceiveAccountsTab } from './GlobalReceiveAccountsTab';
import { GlobalReceiveAssetsTab } from './GlobalReceiveAssetsTab';

type GlobalReceiveSearchStepProps = Omit<GlobalReceiveAssetSections, 'hasMoreOtherAssets'> & {
    activeTab: GlobalReceiveTab;
    heading: ReactNode;
    allowedAccounts?: Account[];
    assetNetworks: readonly NetworkSymbol[];
    accountNetworks: readonly NetworkSymbol[];
    catalogStatus: GlobalReceiveAssetCatalogStatus;
    isAssetDisabled: (asset: TradingAssetOption) => boolean;
    onAccountClick: (account: Account) => void;
    onAddAccountClick: () => void;
    onAssetClick: (asset: TradingAssetOption) => void;
    onCancel: () => void;
    onRetry: () => void;
    onTabChange: (tab: GlobalReceiveTab) => void;
};

export const GlobalReceiveSearchStep = ({
    activeTab: selectedTab,
    heading,
    allowedAccounts,
    myAssets,
    otherAssets,
    assetNetworks,
    accountNetworks,
    catalogStatus,
    isAssetDisabled,
    onAccountClick,
    onAddAccountClick,
    onAssetClick,
    onCancel,
    onRetry,
    onTabChange,
}: GlobalReceiveSearchStepProps) => {
    const isBitcoinOnlyFirmware = useSelector(selectHasBitcoinOnlyFirmware);
    const hasAccountsTab =
        allowedAccounts === undefined || (accountNetworks.length > 0 && allowedAccounts.length > 0);
    const activeTab = !isBitcoinOnlyFirmware && !hasAccountsTab ? 'assets' : selectedTab;

    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const listRef = useRef<HTMLDivElement>(null);

    const reportEntryInteraction = (
        action: ReceiveEntryInteractionAction,
        networkSymbol?: NetworkSymbol,
    ) => {
        analytics.report({
            type: sharedEvents.receiveEntryInteractionEvent.name,
            payload: {
                action,
                networkSymbols: networkSymbol ? [networkSymbol] : undefined,
            },
        });
    };

    const handleTabChange = (tab: GlobalReceiveTab) => {
        if (tab === activeTab) {
            return;
        }

        reportEntryInteraction(tab === 'assets' ? 'assets-tab' : 'accounts-tab');
        onTabChange(tab);
    };

    const handleNetworkFilterChange = (networkSymbol: NetworkSymbol | undefined) => {
        if (networkSymbol) {
            reportEntryInteraction('network-filter-select', networkSymbol);

            return;
        }

        reportEntryInteraction('network-filter-clear');
    };

    const handleViewAccountsClick = () => {
        dispatch(globalSendReceiveFiltersActions.setSearch(''));
        reportEntryInteraction('view-accounts');
        onTabChange('accounts');
    };

    const description = allowedAccounts ? (
        <Translation id="TR_GLOBAL_RECEIVE_FOLDER_NETWORK" />
    ) : (
        <Translation
            id="TR_GLOBAL_RECEIVE_DESCRIPTION"
            values={{
                a: (...chunks) => (
                    <Link
                        href={HOW_TO_CHOOSE_RIGHT_NETWORK_URL}
                        onClick={() => reportEntryInteraction('right-network-link')}
                    >
                        {chunks}
                    </Link>
                ),
            }}
        />
    );

    return (
        <Modal
            width={600}
            padding={{ horizontal: 0, top: 16 }}
            heading={heading}
            description={isBitcoinOnlyFirmware ? undefined : description}
            onCancel={onCancel}
            height={GLOBAL_RECEIVE_MODAL_HEIGHT}
            data-testid="@global-receive/modal"
        >
            <Column gap={8}>
                <Column gap={16} padding={{ horizontal: 16 }}>
                    <GlobalSendReceiveAssetSearch
                        placeholder={
                            activeTab === 'assets'
                                ? 'TR_GLOBAL_RECEIVE_SEARCH_ASSETS'
                                : 'TR_RECEIVE_SEARCH'
                        }
                        listRef={listRef}
                        modal={allowedAccounts ? undefined : 'receive'}
                        networks={activeTab === 'assets' ? assetNetworks : accountNetworks}
                        onNetworkFilterChange={handleNetworkFilterChange}
                        onNetworkFilterOpen={() => reportEntryInteraction('network-filter-open')}
                        shouldResetSearchOnNetworkChange={false}
                    />
                    {!isBitcoinOnlyFirmware && hasAccountsTab && (
                        <SubTabs activeItemId={activeTab}>
                            <SubTabs.Item
                                id="assets"
                                data-testid="@global-receive/tab/assets"
                                onClick={() => handleTabChange('assets')}
                            >
                                <Translation id="TR_GLOBAL_RECEIVE_ASSETS_TAB" />
                            </SubTabs.Item>
                            <SubTabs.Item
                                id="accounts"
                                data-testid="@global-receive/tab/accounts"
                                onClick={() => handleTabChange('accounts')}
                            >
                                <Translation id="TR_GLOBAL_RECEIVE_ACCOUNTS_TAB" />
                            </SubTabs.Item>
                        </SubTabs>
                    )}
                </Column>

                {activeTab === 'assets' ? (
                    <GlobalReceiveAssetsTab
                        myAssets={myAssets}
                        otherAssets={otherAssets}
                        catalogStatus={catalogStatus}
                        isAssetDisabled={isAssetDisabled}
                        listRef={listRef}
                        onAssetClick={onAssetClick}
                        onRetry={onRetry}
                        onViewAccountsClick={hasAccountsTab ? handleViewAccountsClick : undefined}
                    />
                ) : (
                    <GlobalReceiveAccountsTab
                        allowedAccounts={allowedAccounts}
                        onAccountClick={onAccountClick}
                        onAddAccountClick={onAddAccountClick}
                    />
                )}
            </Column>
        </Modal>
    );
};
