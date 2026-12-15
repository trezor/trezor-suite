import { type StakingAmount, stakingAmountSchema } from '@suite-common/earn-staking-common';
import type { GetTrezorBlockchainDep } from '@trezor/blockchain-core';
import type { GetTrezorConnectDep } from '@trezor/connect-common';
import { z } from '@trezor/zod';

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

export const evmUnsignedTxSchema = z.strictObject({
    to: z.string().min(1),
    data: z.string(),
    value: stakingAmountSchema,
    chainId: z.number().int().positive(),
});

export type EvmUnsignedTx = z.infer<typeof evmUnsignedTxSchema>;

export const parseEvmUnsignedTx = (unsignedTx: unknown): EvmUnsignedTx =>
    evmUnsignedTxSchema.parse(unsignedTx);
