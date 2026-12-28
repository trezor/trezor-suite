import styled from 'styled-components';

import { Translation } from '@suite/intl';
import { getNetwork, getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import { Banner } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import {
    MOVE_BLOCKED_ABOUT_SOURCE,
    MOVE_BLOCKED_MESSAGES,
    MOVE_WARNING_MESSAGES,
} from './moveCheckMessages';
import { type MoveCheck } from './moveChecks';

const Notes = styled.div`
    display: flex;
    flex-direction: column;
    gap: 8px;
`;

type MoveCheckNoticeProps = {
    /** Names the notice, so the field it is about can point to it. */
    id: string;
    check: MoveCheck;
    networkSymbol: NetworkSymbol;
    sourceName: string;
    destinationName: string;
};

/** Says in plain words why a move cannot go ahead, or what to know before it does. */
export const MoveCheckNotice = ({
    id,
    check,
    networkSymbol,
    sourceName,
    destinationName,
}: MoveCheckNoticeProps) => {
    const network = getNetwork(networkSymbol).name;
    const coin = getNetworkDisplaySymbol(networkSymbol);
    const minimum = check.minimumAmount ?? '';

    if (check.status === 'blocked') {
        // An alert is read out as soon as it appears: the move cannot go ahead.
        return (
            <div id={id} role="alert">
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
            </div>
        );
    }

    return (
        <Notes id={id} role="status">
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
        </Notes>
    );
};
