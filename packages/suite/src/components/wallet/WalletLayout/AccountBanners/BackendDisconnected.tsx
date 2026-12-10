import { selectFullSelectedAccount } from '@suite/account';
import { Translation } from '@suite/intl';
import { selectIsSuiteOnline } from '@suite/suite-lifecycle';
import {
    blockchainActions,
    selectIsCustomBackendConfigured,
    selectNetworkBlockchainInfo,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { isTrezorConnectBackendType, tryGetAccountIdentity } from '@suite-common/wallet-utils';
import { Banner } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import type { NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import {
    type BackendConnection,
    useBackendsReconnection,
} from '#src/hooks/settings/backends/useBackendReconnection';
import { useSelector } from '#src/hooks/suite/useSelector';

type DisconnectedNotificationProps = {
    symbol: NetworkSymbol;
    connections: readonly BackendConnection[];
};

const DisconnectedNotification = ({ symbol, connections }: DisconnectedNotificationProps) => {
    const { dispatch } = useServices(injectDispatch);
    const { reconnect, isReconnecting, countdownSeconds } = useBackendsReconnection(
        symbol,
        connections,
    );
    const hasCustomBackend = useSelector(state => selectIsCustomBackendConfigured(state, symbol));

    return (
        <Banner
            intent="warning"
            data-testid="@wallet/account-banner/backend-disconnected"
            rightContent={
                <>
                    {/* a retry against a dead custom URL fails without visible change, so it is not the main action */}
                    <Banner.Button
                        onClick={reconnect}
                        isLoading={isReconnecting}
                        priority={hasCustomBackend ? 'secondary' : undefined}
                    >
                        <Translation id="TR_CONNECT" />
                    </Banner.Button>
                    {hasCustomBackend && (
                        <Banner.Button
                            onClick={() =>
                                dispatch(blockchainActions.setBackend({ symbol, type: 'default' }))
                            }
                            data-testid="@wallet/backend-disconnected/use-default-backends"
                        >
                            <Translation id="TR_USE_DEFAULT_BACKENDS" />
                        </Banner.Button>
                    )}
                </>
            }
            description={
                countdownSeconds ? (
                    <Translation
                        id="TR_BACKEND_DISCONNECTED_RECONNECTING"
                        values={{ time: countdownSeconds }}
                    />
                ) : (
                    <Translation id="TR_BACKEND_DISCONNECTED" />
                )
            }
        />
    );
};

type AccountsBackendDisconnectedProps = {
    symbol: NetworkSymbol;
    /** Accounts of the `symbol` network. */
    accounts: readonly Account[];
};

/**
 * One notice for the asset or account, shown as soon as one of the backend connections its
 * accounts are loaded through is down. Its button reconnects all of them: a reconnect costs
 * nothing where the connection is up. Accounts without an identity share the network's connection.
 */
export const AccountsBackendDisconnected = ({
    symbol,
    accounts,
}: AccountsBackendDisconnectedProps) => {
    const networkBlockchain = useSelector(state => selectNetworkBlockchainInfo(state, symbol));
    const online = useSelector(selectIsSuiteOnline);

    const identities = new Set(
        accounts
            // TODO handle non-standard backends differently
            .filter(account => isTrezorConnectBackendType(account.backendType))
            .map(tryGetAccountIdentity),
    );
    const connections = [...identities].map(identity => {
        const chain =
            (identity && networkBlockchain.identityConnections?.[identity]) ?? networkBlockchain;

        return { identity, isConnected: chain.connected, resolveTime: chain.reconnectionTime };
    });

    if (!online || connections.every(connection => connection.isConnected)) return null;

    return <DisconnectedNotification symbol={symbol} connections={connections} />;
};

export const BackendDisconnected = () => {
    const selectedAccount = useSelector(selectFullSelectedAccount);

    if (selectedAccount.status !== 'loaded') return null;

    return (
        <AccountsBackendDisconnected
            symbol={selectedAccount.account.symbol}
            accounts={[selectedAccount.account]}
        />
    );
};
