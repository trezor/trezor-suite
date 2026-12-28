import { Translation } from '@suite/intl';
import { getNetwork } from '@suite-common/wallet-config';
import { Banner } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { useWalletStatus } from '../status/useWalletStatus';

type MoveReadinessNoticeProps = {
    /** The network the move would be made on. */
    networkSymbol: NetworkSymbol;
};

/**
 * Says before the move is handed to Suite's send form that it may not go through: offline, or
 * the network does not answer. It warns and does not block, because the form can still be
 * filled in and has its own checks. Nothing shows when the move can be sent.
 */
export const MoveReadinessNotice = ({ networkSymbol }: MoveReadinessNoticeProps) => {
    const { isOffline, networksDown } = useWalletStatus({ networkSymbol });

    if (!isOffline && networksDown.length === 0) {
        return null;
    }

    return (
        <div role="status">
            <Banner
                intent="warning"
                description={
                    isOffline ? (
                        <Translation id="TR_NS_SEND_OFFLINE_WARNING" />
                    ) : (
                        <Translation
                            id="TR_NS_SEND_NETWORK_DOWN_WARNING"
                            values={{ network: getNetwork(networkSymbol).name }}
                        />
                    )
                }
                data-testid="@north-star/move/readiness"
            />
        </div>
    );
};
