import { Translation } from '@suite/intl';
import { blockchainActions, selectIsCustomBackendConfigured } from '@suite-common/wallet-core';
import { Banner } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import type { NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import {
    type BackendConnection,
    useBackendsReconnection,
} from '#src/hooks/settings/backends/useBackendsReconnection';
import { useSelector } from '#src/hooks/suite/useSelector';

type BackendDisconnectedNotificationProps = {
    symbol: NetworkSymbol;
    connections: readonly BackendConnection[];
};

export const BackendDisconnectedNotification = ({
    symbol,
    connections,
}: BackendDisconnectedNotificationProps) => {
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
