import { selectIsSuiteOnline } from '@suite/suite-lifecycle';
import { selectNetworkBlockchainInfo } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { isTrezorConnectBackendType, tryGetAccountIdentity } from '@suite-common/wallet-utils';
import type { NetworkSymbol } from '@trezor/network-module-types';

import { useSelector } from '#src/hooks/suite/useSelector';

import { BackendDisconnectedNotification } from './BackendDisconnectedNotification';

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

    return <BackendDisconnectedNotification symbol={symbol} connections={connections} />;
};
