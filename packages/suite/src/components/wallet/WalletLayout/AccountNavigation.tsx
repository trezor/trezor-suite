import { useSelector } from 'react-redux';

import { DebugOnlyBadge, selectIsDebugModeActive } from '@suite/debug';
import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { selectIsNftSectionEnabled } from '@suite/settings';
import { type Account } from '@suite-common/wallet-types';
import { hasNetworkFeatures, isTestnet } from '@suite-common/wallet-utils';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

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
    const { dispatch } = useServices(injectDispatch);
    const enabledNftSection = useSelector(selectIsNftSectionEnabled);
    const isDebugModeActive = useSelector(selectIsDebugModeActive);
    const isAssetFirstHome = useIsAssetFirstHome();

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
            isHidden: isAssetFirstHome || !hasNetworkFeatures(account, 'tokens'),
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
            isHidden:
                isAssetFirstHome || !hasNetworkFeatures(account, 'nfts') || !enabledNftSection,
            activeRoutes: ['wallet-nfts', 'wallet-nfts-hidden'],
            'data-testid': '@wallet/menu/wallet-nfts',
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
