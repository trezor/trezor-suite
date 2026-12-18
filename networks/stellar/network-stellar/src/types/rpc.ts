import type { rpc } from '@stellar/stellar-sdk';

import type { StellarAssetRef } from './account';

// Re-exported so consumers need not depend on `@stellar/stellar-sdk` directly.
export type StellarRpcServer = rpc.Server;

export type StellarRpcLedgerEntry = rpc.Api.LedgerEntryResult;

export type StellarRpcSendTransactionResponse = rpc.Api.SendTransactionResponse;

export type StellarRpcGetTransactionResponse = rpc.Api.GetTransactionResponse;

/**
 * What a Soroban contract is, read from its instance on the ledger.
 *
 * `notFound` means the node returned no entry for the contract's instance, as it does for a contract
 * that was never deployed; whether an archived one reads the same depends on the node. `requestFailed`
 * is no answer at all, which the caller may retry.
 */
export type StellarContractAsset =
    | { status: 'classicAsset'; asset: StellarAssetRef }
    | { status: 'contractToken' }
    | { status: 'unsupportedAsset'; name: string }
    | { status: 'notFound' }
    | { status: 'invalidContractId' }
    | { status: 'unreadable'; reason: string }
    | { status: 'requestFailed'; reason: string };
