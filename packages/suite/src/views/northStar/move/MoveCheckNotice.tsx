import { Translation } from '@suite/intl';
import { getNetwork, getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import { Banner, Column } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import {
    MOVE_BLOCKED_ABOUT_SOURCE,
    MOVE_BLOCKED_MESSAGES,
    MOVE_WARNING_MESSAGES,
} from './moveCheckMessages';
import { type MoveCheck } from './moveChecks';

type MoveCheckNoticeProps = {
    check: MoveCheck;
    networkSymbol: NetworkSymbol;
    sourceName: string;
    destinationName: string;
};

/** Says in plain words why a move cannot go ahead, or what to know before it does. */
export const MoveCheckNotice = ({
    check,
    networkSymbol,
    sourceName,
    destinationName,
}: MoveCheckNoticeProps) => {
    const network = getNetwork(networkSymbol).name;
    const coin = getNetworkDisplaySymbol(networkSymbol);
    const minimum = check.minimumAmount ?? '';

    if (check.status === 'blocked') {
        return (
            <Banner
                intent="critical"
                description={
                    <Translation
                        id={MOVE_BLOCKED_MESSAGES[check.reason]}
                        values={{
                            account: MOVE_BLOCKED_ABOUT_SOURCE.includes(check.reason)
                                ? sourceName
                                : destinationName,
                            network,
                            coin,
                            minimum,
                        }}
                    />
                }
                data-testid={`@north-star/move/blocked/${check.reason}`}
            />
        );
    }

    return (
        <Column gap={8} alignItems="stretch">
            {check.warnings.map(warning => (
                <Banner
                    key={warning}
                    intent="warning"
                    description={
                        <Translation
                            id={MOVE_WARNING_MESSAGES[warning]}
                            values={{ account: destinationName, network, coin, minimum }}
                        />
                    }
                    data-testid={`@north-star/move/warning/${warning}`}
                />
            ))}
            <Banner
                intent="info"
                description={<Translation id="TR_NS_MOVE_FEE_NOTE" values={{ network }} />}
                data-testid="@north-star/move/fee-note"
            />
        </Column>
    );
};
