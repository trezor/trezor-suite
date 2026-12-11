import { ContextMessage } from '@suite/message-system';
import { type StakingNetworkType } from '@suite-common/earn-staking-common';
import { Context } from '@suite-common/message-system';
import { type StakingNetworkSymbol } from '@suite-common/wallet-config';

import { useStakingPositionDetail } from './useStakingPositionDetail';

// The message system addresses staking by the mainnet of its chain, so a testnet product shows
// the messages of its mainnet, as the legacy dashboards did.
const MESSAGE_SYSTEM_STAKING_SYMBOL: Record<StakingNetworkType, StakingNetworkSymbol> = {
    ethereum: 'eth',
    solana: 'sol',
    cardano: 'ada',
    tron: 'trx',
};

// What the message system says about staking on the chain of the position, such as an outage.
// Those messages speak of the pooled staking of the chain, so the page of Lido, which is switched
// by its own features, does not show them.
export const StakingPositionDetailContextMessage = () => {
    const { descriptor } = useStakingPositionDetail();

    if (descriptor.providerId === 'lido') {
        return null;
    }

    return (
        <ContextMessage
            context={Context.getStaking(MESSAGE_SYSTEM_STAKING_SYMBOL[descriptor.networkType])}
        />
    );
};
