import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { type NativeStackScreenProps } from '@react-navigation/native-stack';

import { selectAccountListSectionsWithZeroBalanceGroup } from '@suite-common/assets';
import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    type AccountsRootState,
    type TokensRootState,
    selectAccountDefiTokensCount,
    selectAccountManuallyHiddenTokensCount,
    selectAccountNetworkType,
    selectAreTokensSupportedByAccount,
} from '@suite-common/wallet-core';
import {
    AccountDiscoveryFailedBanner,
    type NativeAccountsRootState,
    selectIsAccountDiscoveryFailed,
    useResolvedAccountKey,
} from '@suite-native/accounts';
import { Box, VStack } from '@suite-native/atoms';
import { type RootStackParamList, type RootStackRoutes, Screen } from '@suite-native/navigation';

import { AccountEarnPromoBanner } from '../components/AccountOverview/AccountEarnPromoBanner';
import { AccountOverviewScreenHeader } from '../components/AccountOverview/AccountOverviewScreenHeader';
import { AccountOverviewTabBar } from '../components/AccountOverview/AccountOverviewTabBar';
import { AccountOverviewTabContent } from '../components/AccountOverview/AccountOverviewTabContent';
import { AccountOverviewTronResources } from '../components/AccountOverview/AccountOverviewTronResources';
import { type AccountOverviewTab } from '../components/AccountOverview/types';

type AccountOverviewScreenProps = NativeStackScreenProps<
    RootStackParamList,
    RootStackRoutes.AccountOverview
>;

export const AccountOverviewScreen = ({
    route: {
        params: {
            accountKey: routeAccountKey,
            tab,
            flowType = 'overview',
            networkSymbol,
            accountType,
            accountIndex,
        },
    },
    navigation,
}: AccountOverviewScreenProps) => {
    const [activeTab, setActiveTab] = useState<AccountOverviewTab>(tab ?? 'tokens');

    useEffect(() => {
        if (tab !== undefined) {
            setActiveTab(tab);
        }
    }, [tab]);

    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    const accountKey =
        useResolvedAccountKey({
            deviceKey: selectedDeviceKey,
            accountKey: routeAccountKey,
            networkSymbol,
            accountType,
            accountIndex,
            setParams: navigation.setParams,
        }) ?? routeAccountKey;

    const networkType = useSelector((state: AccountsRootState) =>
        selectAccountNetworkType(state, accountKey),
    );
    const sections = useSelector((state: NativeAccountsRootState) =>
        selectAccountListSectionsWithZeroBalanceGroup(state, accountKey),
    );
    const defiTokenCount = useSelector((state: TokensRootState) =>
        selectAccountDefiTokensCount(state, accountKey),
    );
    const manuallyHiddenTokens = useSelector((state: TokensRootState) =>
        selectAccountManuallyHiddenTokensCount(state, accountKey),
    );
    const isFailed = useSelector((state: NativeAccountsRootState) =>
        selectIsAccountDiscoveryFailed(state, accountKey),
    );
    const areTokensSupported = useSelector((state: NativeAccountsRootState) =>
        selectAreTokensSupportedByAccount(state, accountKey),
    );

    const tokenCount = sections.filter(item => item.type === 'token').length;

    return (
        <Screen
            header={<AccountOverviewScreenHeader accountKey={accountKey} flowType={flowType} />}
            isScrollable={false}
            noHorizontalPadding
            noBottomPadding
            hasBottomInset={false}
        >
            {isFailed ? (
                <Box paddingHorizontal="sp16">
                    <AccountDiscoveryFailedBanner
                        deviceKey={selectedDeviceKey}
                        accountKey={accountKey}
                    />
                </Box>
            ) : (
                <AccountOverviewTabContent
                    accountKey={accountKey}
                    activeTab={activeTab}
                    flowType={flowType}
                    ListHeaderComponent={
                        <VStack spacing="sp16" marginBottom="sp16">
                            <AccountOverviewTronResources
                                accountKey={accountKey}
                                flowType={flowType}
                            />
                            <AccountEarnPromoBanner accountKey={accountKey} />
                            {areTokensSupported && (
                                <AccountOverviewTabBar
                                    activeTab={activeTab}
                                    flowType={flowType}
                                    networkType={networkType ?? undefined}
                                    tokenCount={tokenCount}
                                    defiTokenCount={defiTokenCount}
                                    hiddenTokenCount={manuallyHiddenTokens}
                                    onTabChange={setActiveTab}
                                />
                            )}
                        </VStack>
                    }
                />
            )}
        </Screen>
    );
};
