import { type EthNetwork } from './types';

// The Everstake pool contracts by network: the pool, the treasury it pays unstakes from and an
// instant stake into, and the accounting contract a filled withdraw request is claimed from. The
// staking products and the legacy stake flow read them from here alone.
export const EVERSTAKE_ETHEREUM_POOL_ADDRESSES = {
    eth: {
        pool: '0xD523794C879D9eC028960a231F866758e405bE34',
        withdrawTreasury: '0x19449f0f696703Aa3b1485DfA2d855F33659397a',
        accounting: '0x7a7f0b3c23C23a31cFcb0c44709be70d4D545c6e',
    },
    thod: {
        pool: '0x7967AcFc9EB46cA2d20076B61B05e224F2d0B8b3',
        withdrawTreasury: '0xCDd543223b6ef6CE26E7f80F7837c5C1A88aF683',
        accounting: '0x6Cf2F03804b171ef9CAFC71e302CA0e08A3FDC28',
    },
} as const;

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
