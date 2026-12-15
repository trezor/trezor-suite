import { useEffect, useState } from 'react';

import { selectFullSelectedAccount } from '@suite/account';
import { gotoThunk, selectRouteName } from '@suite/router';
import { addStellarContractTokenThunk } from '@suite-common/wallet-core';
import { hasNetworkFeatures } from '@suite-common/wallet-utils';
import { Column } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { StellarManageTokenModal } from '@trezor/network-stellar-suite';
import { injectDispatch } from '@trezor/redux-utils';
import {
    CoinsTable,
    DefiTokensTable,
    HiddenTokensTable,
    InactiveTokensTable,
    Route,
    type StellarTokenInput,
    StellarTokenInputModal,
    TokensNavigation,
    WalletLayout,
    useIsAssetFirstHome,
    useSelector,
} from '@trezor/suite';

import { AccountHiddenTokensPage } from './AccountHiddenTokensPage';
import { AccountInactiveTokensPage } from './AccountInactiveTokensPage';

const TokensTabs = () => {
    const [searchQuery, setSearchQuery] = useState('');
    const [showManualInput, setShowManualInput] = useState(false);
    const [manualTokenContract, setManualTokenContract] = useState<string | null>(null);

    const selectedAccount = useSelector(selectFullSelectedAccount);
    const { dispatch } = useServices(injectDispatch);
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

    const handleManualActivation = () => {
        setShowManualInput(true);
    };

    const handleManualTokenSubmit = (token: StellarTokenInput) => {
        setShowManualInput(false);

        if (token.standard === 'STELLAR-CONTRACT') {
            dispatch(
                addStellarContractTokenThunk({
                    accountKey: selectedAccount.account.key,
                    contract: token.contract,
                }),
            );

            return;
        }

        setManualTokenContract(`${token.assetCode}-${token.assetIssuer}`);
    };

    const closeManualInput = () => {
        setShowManualInput(false);
    };

    const closeManualActivateModal = () => {
        setManualTokenContract(null);
    };

    // Show manual activation button only on inactive tokens tab for Stellar network
    const showManualActivationButton =
        routeName === 'wallet-tokens-inactive' && selectedAccount.account.networkType === 'stellar';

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

            {showManualInput && (
                <StellarTokenInputModal
                    onSubmit={handleManualTokenSubmit}
                    onCancel={closeManualInput}
                />
            )}

            {manualTokenContract && (
                <StellarManageTokenModal
                    mode="activate"
                    symbol={selectedAccount.account.symbol}
                    contractAddress={manualTokenContract}
                    onCancel={closeManualActivateModal}
                />
            )}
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
