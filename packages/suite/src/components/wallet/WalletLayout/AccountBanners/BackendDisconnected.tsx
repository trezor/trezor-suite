import { selectFullSelectedAccount } from '@suite/account';
import { Translation } from '@suite/intl';
import { selectIsSuiteOnline } from '@suite/suite-lifecycle';
import { getNetwork } from '@suite-common/wallet-config';
import {
    blockchainActions,
    selectIsCustomBackendConfigured,
    selectNetworkBlockchainInfo,
} from '@suite-common/wallet-core';
import type { Account } from '@suite-common/wallet-types';
import { isTrezorConnectBackendType, tryGetAccountIdentity } from '@suite-common/wallet-utils';
import { Banner } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import type { NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { useBackendReconnection } from '#src/hooks/settings/backends/useBackendReconnection';
import { useSelector } from '#src/hooks/suite/useSelector';

type DisconnectedNotificationProps = {
    symbol: NetworkSymbol;
    showNetwork?: boolean;
    identity?: string;
    resolveTime: number | undefined;
};

const DisconnectedNotification = ({
    symbol,
    identity,
    resolveTime,
    showNetwork,
}: DisconnectedNotificationProps) => {
    const { dispatch } = useServices(injectDispatch);
    const { reconnect, isReconnecting, countdownSeconds } = useBackendReconnection(
        symbol,
        identity,
        resolveTime,
    );
    const hasCustomBackend = useSelector(state => selectIsCustomBackendConfigured(state, symbol));

    return (
        <Banner
            intent="warning"
            title={showNetwork ? getNetwork(symbol).name : undefined}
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

type AccountBackendDisconnectedProps = {
    account: Account;
    showNetwork?: boolean;
};

// The backend of one account, for a page that names its account itself rather than selecting it.
export const AccountBackendDisconnected = ({
    account,
    showNetwork,
}: AccountBackendDisconnectedProps) => {
    const networkBlockchain = useSelector(state =>
        selectNetworkBlockchainInfo(state, account.symbol),
    );
    const online = useSelector(selectIsSuiteOnline);

    if (!online) return null;

    // TODO handle non-standard backends differently
    if (!isTrezorConnectBackendType(account.backendType)) return null;

    const identity = tryGetAccountIdentity(account);

    const chain =
        (identity && networkBlockchain?.identityConnections?.[identity]) ?? networkBlockchain;

    if (!chain || chain.connected) return null;

    return (
        <DisconnectedNotification
            symbol={account.symbol}
            showNetwork={showNetwork}
            identity={identity}
            resolveTime={chain.reconnectionTime}
        />
    );
};

export const BackendDisconnected = () => {
    const selectedAccount = useSelector(selectFullSelectedAccount);

    if (selectedAccount.status !== 'loaded') return null;

    return <AccountBackendDisconnected account={selectedAccount.account} />;
};
