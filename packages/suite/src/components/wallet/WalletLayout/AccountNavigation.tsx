import { useSelector } from 'react-redux';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { DebugOnlyBadge, selectIsDebugModeActive } from '@suite/debug';
import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { selectIsNftSectionEnabled } from '@suite/settings';
import {
    type StakingAccountProductRootState,
    selectStakingAccountShownProductDescriptor,
} from '@suite-common/earn-staking';
import { isGroupableEvmAccount, selectIsEvmAccountEnabled } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { hasNetworkFeatures, isTestnet } from '@suite-common/wallet-utils';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { goToStakingPositionThunk } from '#src/actions/wallet/stake/goToStakingPositionThunk';
import { useReportStakingNavigation } from '#src/components/earn/staking/useReportStakingNavigation';
import { useGoToWithAnalytics } from '#src/components/suite/layouts/SuiteLayout/PageHeader/useGoToWithAnalytics';
import {
    type NavigationItem,
    SubpageNavigation,
} from '#src/components/suite/layouts/SuiteLayout/SubpageNavigation';
import { useIsAssetFirstHome } from '#src/views/home/useIsAssetFirstHome';

type AccountNavigationProps = {
    account?: Account;
};

export const AccountNavigation = ({ account }: AccountNavigationProps) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const reportStakingNavigation = useReportStakingNavigation();
    const enabledNftSection = useSelector(selectIsNftSectionEnabled);
    const isDebugModeActive = useSelector(selectIsDebugModeActive);
    const isAssetFirstHome = useIsAssetFirstHome();
    const evmEnabled = useSelector(selectIsEvmAccountEnabled);
    const isAssetOverview =
        isAssetFirstHome || (evmEnabled && !!account && isGroupableEvmAccount(account));

    // The tab opens the account's staking position page, so it shows only when there is one to open.
    const canOpenStakingPosition = useSelector(
        (state: StakingAccountProductRootState) =>
            account !== undefined &&
            selectStakingAccountShownProductDescriptor(state, account.key) !== null,
    );

    const goToWithAnalytics = useGoToWithAnalytics(account);

    const accountTabs: NavigationItem[] = [
        {
            id: 'wallet-index',
            callback: () => {
                goToWithAnalytics({ routeName: 'wallet-index', preserveParams: true });
            },
            title: <Translation id="TR_NAV_TRANSACTIONS" />,
            isHidden: false,
            'data-testid': '@wallet/menu/wallet-overview',
        },
        {
            id: 'wallet-tokens',
            callback: () => {
                goToWithAnalytics({ routeName: 'wallet-tokens', preserveParams: true });
            },
            title: <Translation id="TR_NAV_TOKENS" />,
            isHidden: isAssetOverview || !hasNetworkFeatures(account, 'tokens'),
            activeRoutes: [
                'wallet-tokens',
                'wallet-tokens-hidden',
                'wallet-tokens-inactive',
                'wallet-tokens-defi',
            ],
            'data-testid': '@wallet/menu/wallet-tokens',
        },
        {
            id: 'wallet-nfts',
            callback: () => {
                goToWithAnalytics({ routeName: 'wallet-nfts', preserveParams: true });
            },
            title: <Translation id="TR_NAV_NFTS" />,
            isHidden: isAssetOverview || !hasNetworkFeatures(account, 'nfts') || !enabledNftSection,
            activeRoutes: ['wallet-nfts', 'wallet-nfts-hidden'],
            'data-testid': '@wallet/menu/wallet-nfts',
        },
        {
            id: 'earn-staking-position',
            callback: () => {
                if (!account) return;

                analytics.report({
                    type: events.accountsActionsEvent.name,
                    payload: { symbol: account.symbol, action: 'wallet-staking' },
                });
                reportStakingNavigation('account/navigation', account.symbol);
                dispatch(goToStakingPositionThunk({ accountKey: account.key }));
            },
            title: <Translation id="TR_EARN_STAKING" />,
            // The asset-first account overview has a Staking row in its Assets table instead.
            isHidden: isAssetOverview || !canOpenStakingPosition,
            'data-testid': '@wallet/menu/staking',
        },
        {
            id: 'wallet-coinjoin',
            // Coinjoin surfaces report nothing to analytics.
            callback: () => {
                dispatch(gotoThunk({ routeName: 'wallet-coinjoin', preserveParams: true }));
            },
            title: <Translation id="TR_ACCOUNT_TYPE_COINJOIN" />,
            isHidden: account?.backendType !== 'coinjoin',
            activeRoutes: ['wallet-coinjoin', 'wallet-anonymize'],
            'data-testid': '@wallet/menu/wallet-coinjoin',
        },
        {
            id: 'wallet-details',
            callback: () => {
                goToWithAnalytics({ routeName: 'wallet-details', preserveParams: true });
            },
            title: <Translation id="TR_NAV_DETAILS" />,
            'data-testid': `@wallet/menu/wallet-details`,
        },
        // Debug only: trading form embed preview, revert together with the wallet-trade route
        {
            id: 'wallet-trade',
            callback: () => {
                dispatch(gotoThunk({ routeName: 'wallet-trade', preserveParams: true }));
            },
            title: (
                <DebugOnlyBadge>
                    <Translation id="TR_NAV_TRADE" />
                </DebugOnlyBadge>
            ),
            isHidden: !isDebugModeActive || (!!account && isTestnet(account.symbol)),
            'data-testid': '@wallet/menu/wallet-trade',
        },
    ];

    return <SubpageNavigation data-testid="@wallet/menu " items={accountTabs} />;
};
