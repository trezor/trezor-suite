import { Translation } from '@suite/intl';
import { selectIsSuiteOnline } from '@suite/suite-lifecycle';
import {
    blockchainActions,
    getBackendConnection,
    selectIsCustomBackendConfigured,
    selectNetworkBlockchainInfo,
} from '@suite-common/wallet-core';
import { Banner } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import type { NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { useBackendReconnection } from '#src/hooks/settings/backends/useBackendReconnection';
import { useSelector } from '#src/hooks/suite/useSelector';

type BackendConnectionDisconnectedProps = {
    symbol: NetworkSymbol;
    /** The identity the accounts connect under, as Ethereum accounts do, else the network's shared connection. */
    identity: string | undefined;
};

/** Shown while the connection to the network's backend is down, with a button to reconnect it. */
export const BackendConnectionDisconnected = ({
    symbol,
    identity,
}: BackendConnectionDisconnectedProps) => {
    const { dispatch } = useServices(injectDispatch);
    const isOnline = useSelector(selectIsSuiteOnline);
    const connection = useSelector(state =>
        getBackendConnection(selectNetworkBlockchainInfo(state, symbol), identity),
    );
    const { reconnect, isReconnecting, countdownSeconds } = useBackendReconnection(
        symbol,
        identity,
        connection.reconnectionTime,
    );
    const hasCustomBackend = useSelector(state => selectIsCustomBackendConfigured(state, symbol));

    if (!isOnline || connection.connected) return null;

    return (
        <Banner
            intent="warning"
            data-testid="@wallet/account-banner/backend-disconnected"
            rightContent={
                <>
                    {/* A retry against a dead custom URL fails without visible change, so it is not the main action. */}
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
