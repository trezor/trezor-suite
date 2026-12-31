import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { type AccountsRootState, selectAccountNetworkSymbol } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { Box, useScrollDivider } from '@suite-native/atoms';
import {
    AssetsStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    SendStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { exhaustive } from '@trezor/type-utils';

import { ActiveTokensTab } from './ActiveTokensTab';
import { DefiTokensTab } from './DefiTokensTab';
import { HiddenTokensTab } from './HiddenTokensTab';
import { InactiveTokensTab } from './InactiveTokensTab';
import {
    type AccountAssetsTabListProps,
    type AccountOverviewFlow,
    type AccountOverviewTab,
    type OnScroll,
    type OnSelectAsset,
} from './types';

type AccountOverviewTabContentProps = AccountAssetsTabListProps & {
    accountKey: AccountKey;
    activeTab: AccountOverviewTab;
    flowType: AccountOverviewFlow;
};

type ActiveTabProps = AccountAssetsTabListProps & {
    accountKey: AccountKey;
    activeTab: AccountOverviewTab;
    flowType: AccountOverviewFlow;
    onSelect: OnSelectAsset;
};

const TokensTab = ({
    accountKey,
    activeTab,
    flowType,
    ListHeaderComponent,
    onSelect,
    onScroll,
}: ActiveTabProps & { onScroll: OnScroll }) => {
    switch (activeTab) {
        case 'tokens':
            return (
                <ActiveTokensTab
                    accountKey={accountKey}
                    onSelect={onSelect}
                    flowType={flowType}
                    ListHeaderComponent={ListHeaderComponent}
                    onScroll={onScroll}
                />
            );
        case 'defi':
            return (
                <DefiTokensTab
                    accountKey={accountKey}
                    onSelect={onSelect}
                    ListHeaderComponent={ListHeaderComponent}
                    onScroll={onScroll}
                />
            );
        case 'hidden':
            return (
                <HiddenTokensTab
                    accountKey={accountKey}
                    onSelect={onSelect}
                    flowType={flowType}
                    ListHeaderComponent={ListHeaderComponent}
                    onScroll={onScroll}
                />
            );
        case 'inactive':
            return (
                <InactiveTokensTab
                    accountKey={accountKey}
                    ListHeaderComponent={ListHeaderComponent}
                    onScroll={onScroll}
                />
            );
        default:
            return exhaustive(activeTab);
    }
};

const ActiveTab = (props: ActiveTabProps) => {
    const { scrollDivider, handleScroll } = useScrollDivider();

    return (
        <Box flex={1}>
            {scrollDivider}
            <TokensTab {...props} onScroll={handleScroll} />
        </Box>
    );
};

export const AccountOverviewTabContent = ({
    accountKey,
    activeTab,
    flowType,
    ListHeaderComponent,
}: AccountOverviewTabContentProps) => {
    const navigation =
        useNavigation<StackNavigationProps<RootStackParamList, RootStackRoutes.AccountOverview>>();
    const { analytics } = useServices(injectNativeAnalytics);
    const networkSymbol = useSelector((state: AccountsRootState) =>
        selectAccountNetworkSymbol(state, accountKey),
    );

    const handleSelect = useCallback<OnSelectAsset>(
        ({ tokenContract, tokenSymbol }) => {
            if (!networkSymbol) return;

            if (flowType === 'send') {
                analytics.report({
                    type: events.sendFlowEnteredEvent.name,
                    payload: {
                        location: 'dashboard',
                        assetSymbol: networkSymbol,
                        tokenContract,
                        tokenSymbol,
                    },
                });
                navigation.navigate(RootStackRoutes.SendStack, {
                    screen: SendStackRoutes.SendOutputs,
                    params: { accountKey, tokenContract },
                });
            } else {
                navigation.navigate(RootStackRoutes.AssetsStack, {
                    screen: AssetsStackRoutes.AssetDetail,
                    params: {
                        networkSymbol,
                        tokenContract,
                    },
                });
            }
        },
        [flowType, networkSymbol, analytics, navigation, accountKey],
    );

    return (
        <ActiveTab
            key={activeTab}
            accountKey={accountKey}
            activeTab={activeTab}
            flowType={flowType}
            ListHeaderComponent={ListHeaderComponent}
            onSelect={handleSelect}
        />
    );
};
