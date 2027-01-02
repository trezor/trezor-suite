import { useCallback, useMemo } from 'react';
import { useSelector } from 'react-redux';

import { FlashList } from '@shopify/flash-list';

import {
    getAccountListSectionKey,
    selectAccountListSectionsWithZeroBalanceGroup,
} from '@suite-common/assets';
import { type AccountKey } from '@suite-common/wallet-types';
import {
    AccountsListItem,
    AccountsListStakingItem,
    AccountsListTokenItem,
    type NativeAccountsRootState,
    type OnSelectAccount,
} from '@suite-native/accounts';
import {
    StakingApyBadge,
    TokenYieldRateBadge,
    useStakingDetailNavigation,
    useStakingNavigateAnalytics,
} from '@suite-native/earn';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { ZeroBalanceTokensSection } from './ZeroBalanceTokensSection';
import { isTokenListedInFlow } from './isTokenListedInFlow';
import {
    type AccountAssetsTabListProps,
    type AccountOverviewFlow,
    type OnSelectAsset,
} from './types';
import { useAccountOverviewListContentStyle } from './useAccountOverviewListContentStyle';

const listStyle = prepareNativeStyle(() => ({
    flex: 1,
}));

type ActiveTokensTabProps = AccountAssetsTabListProps & {
    accountKey: AccountKey;
    onSelect: OnSelectAsset;
    flowType: AccountOverviewFlow;
};

type SectionItem = ReturnType<typeof selectAccountListSectionsWithZeroBalanceGroup>[number];
type ActiveTokenListItem = SectionItem & { isFirst: boolean; isLast: boolean };

const getSectionsInFlow = (sections: SectionItem[], flowType: AccountOverviewFlow) =>
    sections.flatMap((section): SectionItem[] => {
        switch (section.type) {
            case 'staking':
                return flowType === 'overview' ? [section] : [];
            case 'token':
                return isTokenListedInFlow(section.token, flowType) ? [section] : [];
            case 'zeroBalance': {
                const tokens = section.tokens.filter(token => isTokenListedInFlow(token, flowType));

                return tokens.length > 0 ? [{ ...section, tokens }] : [];
            }
            default:
                return [section];
        }
    });

export const ActiveTokensTab = ({
    accountKey,
    onSelect,
    flowType,
    ListHeaderComponent,
    onScroll,
}: ActiveTokensTabProps) => {
    const { applyStyle } = useNativeStyles();
    const listContentStyle = useAccountOverviewListContentStyle();
    const { navigateToStakingDetail } = useStakingDetailNavigation();
    const reportStakingNavigate = useStakingNavigateAnalytics();

    const activeTokensSections = useSelector((state: NativeAccountsRootState) =>
        selectAccountListSectionsWithZeroBalanceGroup(state, accountKey),
    );

    const handleSelectAccount: OnSelectAccount = useCallback(
        ({ account, tokenAddress, tokenSymbol, isStaking }) => {
            if (isStaking) {
                reportStakingNavigate(account, 'account/navigation');
                navigateToStakingDetail({ accountKey: account.key, symbol: account.symbol });

                return;
            }
            onSelect({ tokenContract: tokenAddress, tokenSymbol });
        },
        [onSelect, navigateToStakingDetail, reportStakingNavigate],
    );

    const listItems: ActiveTokenListItem[] = useMemo(
        () =>
            getSectionsInFlow(activeTokensSections, flowType).map((item, index, arr) => ({
                ...item,
                isFirst: index === 0,
                isLast: index === arr.length - 1,
            })),
        [activeTokensSections, flowType],
    );

    const renderItem = useCallback(
        ({ item }: { item: ActiveTokenListItem }) => {
            switch (item.type) {
                case 'account':
                    return (
                        <AccountsListItem
                            {...item}
                            isNativeCoinOnly
                            hasBackground
                            showDivider
                            onPress={handleSelectAccount}
                            badges={
                                <TokenYieldRateBadge account={item.account} variant="inactive" />
                            }
                        />
                    );
                case 'staking':
                    return (
                        <AccountsListStakingItem
                            {...item}
                            hasBackground
                            onPress={() =>
                                handleSelectAccount({
                                    account: item.account,
                                    isStaking: true,
                                    hasAnyKnownTokens: false,
                                })
                            }
                            badges={<StakingApyBadge account={item.account} />}
                        />
                    );
                case 'token':
                    return (
                        <AccountsListTokenItem
                            {...item}
                            hasBackground
                            badges={
                                <TokenYieldRateBadge
                                    account={item.account}
                                    token={item.token}
                                    variant="inactive"
                                />
                            }
                            onSelectAccount={() =>
                                handleSelectAccount({
                                    account: item.account,
                                    tokenAddress: item.token.contract,
                                    tokenSymbol: item.token.symbol,
                                    hasAnyKnownTokens: true,
                                })
                            }
                        />
                    );
                case 'zeroBalance':
                    return (
                        <ZeroBalanceTokensSection
                            tokens={item.tokens}
                            account={item.account}
                            onSelect={onSelect}
                        />
                    );
            }
        },
        [handleSelectAccount, onSelect],
    );

    return (
        <FlashList
            style={applyStyle(listStyle)}
            contentContainerStyle={listContentStyle}
            data={listItems}
            keyExtractor={getAccountListSectionKey}
            getItemType={item => item.type}
            renderItem={renderItem}
            ListHeaderComponent={ListHeaderComponent}
            onScroll={onScroll}
        />
    );
};
