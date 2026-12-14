import { selectDeviceStaticSessionId } from '@suite-common/device';
import { getNetwork } from '@suite-common/wallet-config';
import { selectEffectiveBackendType } from '@suite-common/wallet-core';
import { isTrezorConnectBackendType, tryGetAccountIdentity } from '@suite-common/wallet-utils';
import type { NetworkSymbol } from '@trezor/network-module-types';

import { useSelector } from '#src/hooks/suite/useSelector';

import { BackendConnectionDisconnected } from './BackendConnectionDisconnected';

type WalletBackendDisconnectedProps = {
    networkSymbol: NetworkSymbol;
};

/**
 * The backend notice for all the selected wallet's accounts of a network: they share one
 * connection, the wallet's own on Ethereum networks, else the one the network shares.
 */
export const WalletBackendDisconnected = ({ networkSymbol }: WalletBackendDisconnectedProps) => {
    const deviceState = useSelector(selectDeviceStaticSessionId);
    const backendType = useSelector(state => selectEffectiveBackendType(state, networkSymbol));

    // TODO: Handle non-standard backends differently.
    if (deviceState === null || !isTrezorConnectBackendType(backendType)) return null;

    const { networkType } = getNetwork(networkSymbol);

    return (
        <BackendConnectionDisconnected
            symbol={networkSymbol}
            identity={tryGetAccountIdentity({ networkType, deviceState })}
        />
    );
};
