import type { StellarAssetRef } from '../types/account';

export * from './accountTransactions';
export * from './decimals';
export * from './memo';
export * from './rpc';
export * from './stellarToml';
export { STELLAR_CONTRACT_TOKENS } from './soroban';
export type { StellarContractToken } from './soroban';
export * from './tokenMetadata';
export * from './transactionLabels';

// 0.5 XLM, https://developers.stellar.org/docs/learn/fundamentals/stellar-data-structures/accounts#base-reserves
export const STELLAR_BASE_RESERVE = '5000000';

// https://developers.stellar.org/docs/learn/encyclopedia/transactions-specialized/memos
export const STELLAR_TEXT_MEMO_MAX_BYTES = 28;

/**
 * Coin definitions key classic assets as `CODE-ISSUER` and native SEP-41 tokens by their bare
 * `C…` contract address. Only the former names a trustline, so only the former can be activated.
 */
export const isStellarClassicAssetKey = (contract: string) => contract.includes('-');

/** The `CODE-ISSUER` key coin definitions use for a classic asset. */
export const toClassicAssetContract = ({ assetCode, assetIssuer }: StellarAssetRef) =>
    `${assetCode}-${assetIssuer}`;
