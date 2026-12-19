import { EVERSTAKE_ETHEREUM_POOL_ADDRESSES } from '@suite-common/wallet-constants';

import { type EthNetwork } from './types';

export type EthNetworkAddresses = {
    addressContractAccounting: string;
    addressContractPool: string;
    addressContractWithdrawTreasury: string;
};

export const ETH_NETWORK_ADDRESSES: Record<EthNetwork, EthNetworkAddresses> = {
    mainnet: {
        addressContractAccounting: EVERSTAKE_ETHEREUM_POOL_ADDRESSES.eth.accounting,
        addressContractPool: EVERSTAKE_ETHEREUM_POOL_ADDRESSES.eth.pool,
        addressContractWithdrawTreasury: EVERSTAKE_ETHEREUM_POOL_ADDRESSES.eth.withdrawTreasury,
    },
    hoodi: {
        addressContractAccounting: EVERSTAKE_ETHEREUM_POOL_ADDRESSES.thod.accounting,
        addressContractPool: EVERSTAKE_ETHEREUM_POOL_ADDRESSES.thod.pool,
        addressContractWithdrawTreasury: EVERSTAKE_ETHEREUM_POOL_ADDRESSES.thod.withdrawTreasury,
    },
};
