import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { type ExplorerState, selectExplorer } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { hasNetworkFeatures } from '@suite-common/wallet-utils';
import { isWalletConnectSupportedNetwork } from '@suite-common/walletconnect';
import { Column, TextButton } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

type NetworkLinksProps = {
    networkSymbol: NetworkSymbol;
    accounts: readonly Account[];
};

/** Sign & verify, WalletConnect and the explorer, each only where Suite supports it. */
export const NetworkLinks = ({ networkSymbol, accounts }: NetworkLinksProps) => {
    const explorer = useSelector((state: ExplorerState) => selectExplorer(state, networkSymbol));
    const { dispatch } = useServices(injectDispatch);

    const signVerifyAccount = accounts.find(account => hasNetworkFeatures(account, 'sign-verify'));
    const explorerUrl =
        explorer === undefined ? undefined : `${explorer.base}${explorer.queryString ?? ''}`;

    return (
        <Column gap={12} alignItems="flex-start" data-testid="@north-star/network-details/links">
            {signVerifyAccount !== undefined && (
                <TextButton
                    onClick={() =>
                        dispatch(
                            gotoThunk({
                                routeName: 'wallet-sign-verify',
                                params: {
                                    symbol: signVerifyAccount.symbol,
                                    accountIndex: signVerifyAccount.index,
                                    accountType: signVerifyAccount.accountType,
                                },
                            }),
                        )
                    }
                    data-testid="@north-star/network-details/sign-verify"
                >
                    <Translation id="TR_NAV_SIGN_AND_VERIFY" />
                </TextButton>
            )}
            {isWalletConnectSupportedNetwork(networkSymbol) && (
                <TextButton
                    onClick={() => dispatch(gotoThunk({ routeName: 'settings-connected-apps' }))}
                    data-testid="@north-star/network-details/walletconnect"
                >
                    <Translation id="TR_WALLETCONNECT" />
                </TextButton>
            )}
            {explorerUrl !== undefined && (
                <TextButton
                    href={explorerUrl}
                    target="_blank"
                    data-testid="@north-star/network-details/explorer"
                >
                    <Translation id="TR_VIEW_IN_EXPLORER" />
                </TextButton>
            )}
        </Column>
    );
};
