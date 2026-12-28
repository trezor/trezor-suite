import { Translation } from '@suite/intl';
import { getNetwork } from '@suite-common/wallet-config';
import { startOrRestartDiscoveryThunk } from '@suite-common/wallet-core';
import { Banner, Column } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { useWalletStatus } from './useWalletStatus';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';

type WalletStatusLinesProps = {
    /** Narrows the lines to one account: only its networks are named. */
    multichainAccountId?: MultichainAccountId;
    /** Narrows the lines to one network. */
    networkSymbol?: NetworkSymbol;
};

/**
 * The lines at the top of a page that say its numbers may not be current: offline, a network
 * that does not answer, or accounts that could not be loaded. Nothing shows when all is well,
 * and the page under it always stays readable.
 */
export const WalletStatusLines = ({
    multichainAccountId,
    networkSymbol,
}: WalletStatusLinesProps) => {
    const { isOffline, networksDown, hasDiscoveryError } = useWalletStatus({
        multichainAccountId,
        networkSymbol,
    });
    const { dispatch } = useServices(injectDispatch);

    if (!isOffline && networksDown.length === 0 && !hasDiscoveryError) {
        return null;
    }

    return (
        <Column gap={8} alignItems="stretch" data-testid="@north-star/status">
            {isOffline && (
                <div role="status">
                    <Banner
                        intent="warning"
                        description={<Translation id="TR_NS_STATUS_OFFLINE" />}
                        data-testid="@north-star/status/offline"
                    />
                </div>
            )}
            {networksDown.length > 0 && (
                <div role="status">
                    <Banner
                        intent="warning"
                        description={
                            <Translation
                                id="TR_NS_STATUS_NETWORKS_DOWN"
                                values={{
                                    count: networksDown.length,
                                    networks: networksDown
                                        .map(symbol => getNetwork(symbol).name)
                                        .join(', '),
                                }}
                            />
                        }
                        data-testid="@north-star/status/networks-down"
                    />
                </div>
            )}
            {hasDiscoveryError && (
                <div role="status">
                    <Banner
                        intent="warning"
                        description={<Translation id="TR_NS_STATUS_DISCOVERY_FAILED" />}
                        rightContent={
                            <Banner.Button
                                onClick={() =>
                                    dispatch(startOrRestartDiscoveryThunk({ trigger: 'retry' }))
                                }
                                data-testid="@north-star/status/discovery-failed/retry"
                            >
                                <Translation id="TR_RETRY" />
                            </Banner.Button>
                        }
                        data-testid="@north-star/status/discovery-failed"
                    />
                </div>
            )}
        </Column>
    );
};
