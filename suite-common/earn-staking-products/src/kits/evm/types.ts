import {
    type EvmUnsignedTx,
    type StakingAmount,
    evmUnsignedTxSchema,
} from '@suite-common/earn-staking-common';
import type { GetTrezorBlockchainDep } from '@trezor/blockchain-core';
import type { GetTrezorConnectDep } from '@trezor/connect-common';

export type EvmKitBlockchainDep = GetTrezorBlockchainDep<
    'estimateFee' | 'getAccountInfo' | 'pushTransaction'
>;

export type EvmKitConnectDep = GetTrezorConnectDep<'ethereumSignTransaction'>;

export type EvmKitDeps = EvmKitBlockchainDep & EvmKitConnectDep;

export type EvmContractCall = {
    to: string;
    data: string;
    value: StakingAmount;
};

export type { EvmUnsignedTx };

export const parseEvmUnsignedTx = (unsignedTx: unknown): EvmUnsignedTx =>
    evmUnsignedTxSchema.parse(unsignedTx);
