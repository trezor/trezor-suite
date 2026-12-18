import type { GetTrezorBlockchainDep } from '@trezor/blockchain-core';
import { asCoinSymbol } from '@trezor/connect-common';
import type {
    RbfTransactionParams,
    SignTransactionAccount,
    WalletAccountTransaction,
} from '@trezor/network-module-suite-common-types';

import { getEvmNonceInfo, getEvmNonceInfoFromConfirmedNonce } from './evmNonce';

export type ResolveEthereumNonceDeps = GetTrezorBlockchainDep<'getAccountInfo'>;

export type ResolveEthereumNonceParams = {
    selectedAccount: Pick<SignTransactionAccount, 'symbol' | 'descriptor' | 'deviceState' | 'misc'>;
    rbfParams?: RbfTransactionParams;
    accountTransactions: readonly WalletAccountTransaction[];
    // Required (yet optional for types to match) on purpose: every caller must consciously decide whether to pay for
    // the authoritative mined-only backend nonce (outgoing txs) or skip it (RBF / display-only).
    // Silently omitting it is exactly how the staking/WalletConnect/earn flows ended up stale.
    fetchConfirmedNonce?: boolean;
};

export type ResolveEthereumNonceResult = {
    nonce: string;
    confirmedNonce: string;
};

export type ResolveEthereumNonce = (
    params: ResolveEthereumNonceParams,
) => Promise<ResolveEthereumNonceResult>;

/**
 * Resolves the nonce to use for the next Ethereum transaction.
 *
 * For RBF (cancel / speed-up) the original tx's nonce is reused. Otherwise:
 *  - `confirmedNonce` = the mined-only nonce from blockbook when `fetchConfirmedNonce` is true and
 *    the backend supports it (trezor/blockbook#1562), trusted as-is; otherwise the account's
 *    last-synced nonce from the backend (account.misc.nonce), reconciled against local tx data
 *    since it can be stale/pending-inclusive.
 *  - `nonce` (signing default) = `confirmedNonce` advanced past any *contiguous* outgoing pending
 *    txs. Gapped pending txs (e.g. a stuck tx far above the confirmed nonce) are ignored, so the
 *    suggestion fills the gap instead of queueing behind an unmineable tx.
 */
export const createResolveEthereumNonce =
    (deps: ResolveEthereumNonceDeps): ResolveEthereumNonce =>
    async ({ selectedAccount, rbfParams, accountTransactions, fetchConfirmedNonce }) => {
        // For RBF (cancel / speed-up) always use the original tx's nonce.
        // confirmedNonce is only consumed for custom-nonce validation (non-RBF), so mirror nonce here.
        if (rbfParams?.type === 'ethereum' && typeof rbfParams.ethereumNonce === 'number') {
            const rbfNonce = rbfParams.ethereumNonce.toString();

            return { nonce: rbfNonce, confirmedNonce: rbfNonce };
        }

        // Use the account's nonce from the last sync as the base. Optionally override with blockbook's
        // mined-only nonce (trezor/blockbook#1562) when the caller opts in — it costs an extra backend
        // call but is authoritative and unaffected by local pending-tx state.
        let accountNonce = parseInt(selectedAccount.misc?.nonce ?? '0', 10);
        let accountNonceIsConfirmed = false;
        if (fetchConfirmedNonce) {
            // A backend failure (rejection or unsuccessful response) must not block signing — swallow it
            // and fall back to local derivation below.
            try {
                const accountInfoResponse = await deps.getTrezorBlockchain().getAccountInfo({
                    coin: asCoinSymbol(selectedAccount.symbol),
                    descriptor: selectedAccount.descriptor,
                    identity: selectedAccount.deviceState,
                    details: 'basic',
                    confirmedNonce: true,
                });

                if (
                    accountInfoResponse?.success &&
                    accountInfoResponse.payload.misc?.confirmedNonce != null
                ) {
                    accountNonce = parseInt(accountInfoResponse.payload.misc.confirmedNonce, 10);
                    accountNonceIsConfirmed = true;
                }
            } catch {
                // ignore — local derivation below
            }
        }

        // A properly mined-only nonce fetched above is already trustworthy: reconciling it further
        // against local tx data (getEvmNonceInfo) would let a single bad locally-known nonce override
        // an otherwise-correct backend answer. Only account.misc.nonce (unconfirmed/untrusted) needs
        // that reconciliation.
        const { nextNonce, confirmedNonce } = accountNonceIsConfirmed
            ? getEvmNonceInfoFromConfirmedNonce(accountNonce, accountTransactions)
            : getEvmNonceInfo(accountNonce, accountTransactions);

        return { nonce: nextNonce.toString(), confirmedNonce: confirmedNonce.toString() };
    };
