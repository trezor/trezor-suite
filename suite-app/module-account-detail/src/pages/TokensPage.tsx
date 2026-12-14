import { useEffect, useState } from 'react';

import { selectFullSelectedAccount } from '@suite/account';
import { gotoThunk, selectRouteName } from '@suite/router';
import { hasNetworkFeatures } from '@suite-common/wallet-utils';
import { Column } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectGetAssetActivation } from '@trezor/network-module-suite-types';
import { injectDispatch } from '@trezor/redux-utils';
import {
    CoinsTable,
    DefiTokensTable,
    HiddenTokensTable,
    InactiveTokensTable,
    Route,
    TokensNavigation,
    WalletLayout,
    useIsAssetFirstHome,
    useSelector,
} from '@trezor/suite';

import { AccountHiddenTokensPage } from './AccountHiddenTokensPage';
import { AccountInactiveTokensPage } from './AccountInactiveTokensPage';

const TokensTabs = () => {
    const [searchQuery, setSearchQuery] = useState('');

    const selectedAccount = useSelector(selectFullSelectedAccount);
    const { dispatch, getAssetActivation } = useServices(injectDispatch, injectGetAssetActivation);
    const routeName = useSelector(selectRouteName);

    useEffect(() => {
        if (
            selectedAccount.status === 'loaded' &&
            !hasNetworkFeatures(selectedAccount.account, 'tokens') &&
            routeName !== 'wallet-index'
        ) {
            dispatch(gotoThunk({ routeName: 'wallet-index', preserveParams: true }));
        }
    }, [selectedAccount, dispatch, routeName]);

    if (selectedAccount.status !== 'loaded') {
        return <WalletLayout title="TR_TOKENS" account={selectedAccount} />;
    }

    const { account } = selectedAccount;
    const assetActivation = getAssetActivation(account.symbol);

    const handleManualActivation = () => {
        assetActivation?.activateManually({ account });
    };

    const showManualActivationButton =
        routeName === 'wallet-tokens-inactive' && assetActivation !== null;

    return (
        <WalletLayout title="TR_TOKENS" account={selectedAccount}>
            <Column gap={20}>
                <TokensNavigation
                    selectedAccount={selectedAccount}
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    onManualActivation={handleManualActivation}
                    showManualActivation={showManualActivationButton}
                />
                <Route name="wallet-tokens">
                    <CoinsTable selectedAccount={selectedAccount} searchQuery={searchQuery} />
                </Route>
                <Route name="wallet-tokens-hidden">
                    <HiddenTokensTable
                        selectedAccount={selectedAccount}
                        searchQuery={searchQuery}
                    />
                </Route>
                <Route name="wallet-tokens-inactive">
                    <InactiveTokensTable
                        selectedAccount={selectedAccount}
                        searchQuery={searchQuery}
                    />
                </Route>
                <Route name="wallet-tokens-defi">
                    <DefiTokensTable selectedAccount={selectedAccount} searchQuery={searchQuery} />
                </Route>
            </Column>
        </WalletLayout>
    );
};

export const TokensPage = () => {
    const routeName = useSelector(selectRouteName);
    const isAssetFirstHome = useIsAssetFirstHome();

    if (isAssetFirstHome && routeName === 'wallet-tokens-hidden') {
        return <AccountHiddenTokensPage />;
    }

    if (isAssetFirstHome && routeName === 'wallet-tokens-inactive') {
        return <AccountInactiveTokensPage />;
    }

    return <TokensTabs />;
};
