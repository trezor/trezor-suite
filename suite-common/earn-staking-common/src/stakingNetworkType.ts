import { z } from '@trezor/zod';

/**
 * The chains the staking model has kits for. A product states its own, so a testnet product
 * shares the type of its mainnet and no consumer derives it from a symbol or an account.
 */
export const STAKING_NETWORK_TYPES = ['ethereum', 'solana', 'cardano', 'tron'] as const;

export const stakingNetworkTypeSchema = z.enum(STAKING_NETWORK_TYPES);

export type StakingNetworkType = z.infer<typeof stakingNetworkTypeSchema>;
