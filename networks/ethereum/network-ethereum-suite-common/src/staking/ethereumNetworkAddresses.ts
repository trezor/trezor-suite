import { EVERSTAKE_ETHEREUM_POOL_ADDRESSES } from '@suite-common/wallet-constants';

import { type EthNetwork } from './types';

export type EthNetworkAddresses = {
    addressContractAccounting: string;
    addressContractPool: string;
    addressContractWithdrawTreasury: string;
};

export const ETH_NETWORK_ADDRESSES: Record<EthNetwork, EthNetworkAddresses> = {
    mainnet: {
        addressContractAccounting: '0x7a7f0b3c23C23a31cFcb0c44709be70d4D545c6e',
        addressContractPool: EVERSTAKE_ETHEREUM_POOL_ADDRESSES.eth.pool,
        addressContractWithdrawTreasury: EVERSTAKE_ETHEREUM_POOL_ADDRESSES.eth.withdrawTreasury,
    },
    hoodi: {
        addressContractAccounting: '0x6Cf2F03804b171ef9CAFC71e302CA0e08A3FDC28',
        addressContractPool: EVERSTAKE_ETHEREUM_POOL_ADDRESSES.thod.pool,
        addressContractWithdrawTreasury: EVERSTAKE_ETHEREUM_POOL_ADDRESSES.thod.withdrawTreasury,
    },
};
