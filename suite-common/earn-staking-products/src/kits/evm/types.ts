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

export const EVM_KIT_ERROR_CODES = {
    chainMismatch: 'chain-mismatch',
    feeEstimateFailed: 'fee-estimate-failed',
    feeLevelUnavailable: 'fee-level-unavailable',
    insufficientFunds: 'insufficient-funds',
    networkRatesUnavailable: 'network-rates-unavailable',
    nonceTooLow: 'nonce-too-low',
    nonceUnavailable: 'nonce-unavailable',
    replacementUnderpriced: 'replacement-underpriced',
    unsupportedNetwork: 'unsupported-network',
} as const;

export type EvmKitErrorCode = (typeof EVM_KIT_ERROR_CODES)[keyof typeof EVM_KIT_ERROR_CODES];

export const evmUnsignedTxSchema = z.strictObject({
    to: z.string().min(1),
    data: z.string(),
    value: stakingAmountSchema,
    chainId: z.number().int().positive(),
});

export type EvmUnsignedTx = z.infer<typeof evmUnsignedTxSchema>;

export const parseEvmUnsignedTx = (unsignedTx: unknown): EvmUnsignedTx =>
    evmUnsignedTxSchema.parse(unsignedTx);
