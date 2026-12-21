import type { AccountTransaction } from '@trezor/connect-common';
import type { WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

// The fields the nonce walk reads, so a caller with its own transaction shape, as the staking kit,
// walks the same way.
export type EvmNonceTransaction = Pick<AccountTransaction, 'blockHeight' | 'ethereumSpecific'>;

const isPending = (tx: Pick<EvmNonceTransaction, 'blockHeight'>) =>
    !tx.blockHeight || tx.blockHeight < 0;

// isAccountOwned is set by enhanceVinVout at transform time; the descriptor comparison is the
// fallback for records where it is absent, and is case-insensitive because EVM addresses reach us in
// mixed EIP-55 casing (cf. isOutgoing in blockchain-link-utils).
/**
 * Whether the account itself signed (and paid for) the transaction.
 *
 * Deliberately not `tx.type`, which is a display label: it reads 'sent' for any transaction moving
 * value out of the account — including one signed by a stranger, since an ERC-20 Transfer log or a
 * transferFrom(account, …) call may name any `from` — and 'failed' for the account's own reverted
 * sends. EVM nonce arithmetic needs authorship instead: a foreign transaction carries the *signer's*
 * nonce, which says nothing about this account, while an own failed or contract-deployment
 * transaction consumes a nonce exactly like a plain send.
 */
export const isEvmTransactionSignedByDescriptor = (
    details: AccountTransaction['details'] | undefined,
    descriptor: string,
): boolean =>
    !!details?.vin?.some(
        vin =>
            vin.isAccountOwned ||
            vin.addresses?.some(address => address.toLowerCase() === descriptor.toLowerCase()),
    );

export const isSignedByAccount = (tx: Pick<WalletAccountTransaction, 'details' | 'descriptor'>) =>
    isEvmTransactionSignedByDescriptor(tx.details, tx.descriptor);

export type EvmNonceInfo = {
    confirmedNonce: number;
    nextNonce: number;
    pendingNonces: number[];
    // The account's own locally-known confirmed nonces. Exposed so a 'superseded' reading can be
    // corroborated against a real confirmed tx at that nonce (see getPendingEvmNonceStatus) rather
    // than inferred from a scalar confirmedNonce that can transiently run ahead of the tx list.
    confirmedNonces: number[];
};

export const getEvmNonceSets = (ownNonceTxs: readonly EvmNonceTransaction[]) => {
    // A nonce that's confirmed locally is ground truth. If a stale "pending" record for the same
    // nonce also lingers (e.g. a speed-up/cancel replacement got confirmed but the original's
    // local record was never swept — see replaceTransactionThunk), drop the pending duplicate so
    // it can't inflate nextNonce past where it actually is.
    const confirmedNonces = new Set(
        ownNonceTxs
            .filter(tx => !isPending(tx))
            .map(tx => tx.ethereumSpecific?.nonce)
            .filter((nonce): nonce is number => typeof nonce === 'number'),
    );

    const pendingNonceSet = new Set(
        ownNonceTxs
            .filter(isPending)
            .map(tx => tx.ethereumSpecific?.nonce)
            .filter((nonce): nonce is number => typeof nonce === 'number')
            .filter(nonce => !confirmedNonces.has(nonce)),
    );

    return { confirmedNonces, pendingNonceSet };
};

export const getOwnEvmNonceSets = (transactions: readonly WalletAccountTransaction[]) =>
    getEvmNonceSets(transactions.filter(isSignedByAccount));

/**
 * Returns the next EVM nonce to use, walking past any contiguous outgoing pending txs starting
 * from `accountNonce`. Stops at the first gap so a stuck/gapped tx does not inflate the result.
 * Takes the account's full (unfiltered) local tx list — it needs both pending and confirmed
 * entries to spot a pending tx whose nonce was already confirmed under a different txid.
 *
 * `accountNonce` here is treated as *untrusted* (e.g. `account.misc.nonce`, which can be
 * stale/pending-inclusive — trezor/blockbook#1562) and is reconciled against local tx data. When
 * a properly mined-only nonce is already available (fetched live via
 * `TrezorBlockchain.getAccountInfo({ confirmedNonce: true })`), use `getEvmNonceInfoFromConfirmedNonce`
 * instead — running an already-trustworthy value through this reconciliation is not just
 * redundant, it's actively harmful: a single bad locally-known nonce (e.g. corrupted/malformed tx
 * data) can override an otherwise-correct backend answer.
 */
export const getEvmNonceInfo = (
    accountNonce: number,
    transactions: readonly WalletAccountTransaction[],
): EvmNonceInfo => {
    const { confirmedNonces, pendingNonceSet } = getOwnEvmNonceSets(transactions);

    // accountNonce (e.g. account.misc.nonce) can lag behind the local tx list if it hasn't been
    // refreshed since a confirmed tx was locally picked up. A locally confirmed nonce proves a
    // higher true nonce exists, so it's a floor accountNonce can't be below. The floor walks up
    // contiguously rather than jumping to max(confirmedNonces): an isolated outlier (a corrupted
    // record, or a nonce that never belonged to this account) is then never reached — see
    // getEvmNonceInfoFromConfirmedNonce for the same reasoning.
    let effectiveAccountNonce = accountNonce;
    while (confirmedNonces.has(effectiveAccountNonce)) effectiveAccountNonce += 1;

    // effectiveAccountNonce may still overstate reality via blockbook's pending nonce
    // (eth_getTransactionCount("pending")), which already advances past consecutive mempool txs —
    // including ones Suite doesn't know about (sent from another wallet). A locally-known pending
    // tx at nonce N proves the chain hasn't confirmed N yet, so the true confirmed nonce can't
    // exceed the lowest pending nonce we see.
    const lowestPendingNonce =
        pendingNonceSet.size > 0 ? Math.min(...pendingNonceSet) : effectiveAccountNonce;
    const confirmedNonce = Math.min(effectiveAccountNonce, lowestPendingNonce);

    let nextNonce = confirmedNonce;
    while (pendingNonceSet.has(nextNonce)) nextNonce += 1;

    return {
        confirmedNonce,
        nextNonce,
        pendingNonces: [...pendingNonceSet],
        confirmedNonces: [...confirmedNonces],
    };
};

export type GetEvmNonceInfoFromOwnTransactionsParams = {
    confirmedNonce: number;
    ownTransactions: readonly EvmNonceTransaction[];
};

// The walk of getEvmNonceInfoFromConfirmedNonce, over transactions the caller already knows the
// account signed.
export const getEvmNonceInfoFromOwnTransactions = ({
    confirmedNonce,
    ownTransactions,
}: GetEvmNonceInfoFromOwnTransactionsParams): EvmNonceInfo => {
    const { confirmedNonces, pendingNonceSet } = getEvmNonceSets(ownTransactions);

    let nextNonce = confirmedNonce;
    while (pendingNonceSet.has(nextNonce) || confirmedNonces.has(nextNonce)) nextNonce += 1;

    return {
        confirmedNonce,
        nextNonce,
        pendingNonces: [...pendingNonceSet],
        confirmedNonces: [...confirmedNonces],
    };
};

/**
 * Same shape as `getEvmNonceInfo`, but for a `confirmedNonce` that's already trustworthy (fetched
 * live from the backend). Skips `getEvmNonceInfo`'s local-data reconciliation entirely — that
 * logic exists only to compensate for an unreliable `account.misc.nonce`, and applying it here
 * would let a single bad locally-known nonce override a correct backend answer. The only local
 * adjustment still needed is walking forward past the account's own contiguous txs, since those are
 * what a new send must avoid colliding with.
 *
 * The walk advances over both pending and locally-confirmed nonces. Advancing over pending covers
 * the queue a new send must skip; advancing over confirmed bridges the brief window while a tx is
 * confirming, when the tx list has already recorded it as confirmed but the backend `confirmedNonce`
 * hasn't caught up yet (fetchAndUpdateAccountThunk updates the tx list before it re-fetches
 * account.misc.nonce). Without bridging that just-confirmed slot, `nextNonce` would momentarily lag,
 * making the higher still-pending txs read as a nonce gap and flash a false warning in the tx list.
 * The walk stays contiguous from `confirmedNonce`, so an isolated bad/outlier local nonce can't
 * inflate the result the way `getEvmNonceInfo`'s global-max floor would (a non-contiguous nonce is
 * never reached).
 */
export const getEvmNonceInfoFromConfirmedNonce = (
    confirmedNonce: number,
    transactions: readonly WalletAccountTransaction[],
): EvmNonceInfo =>
    getEvmNonceInfoFromOwnTransactions({
        confirmedNonce,
        ownTransactions: transactions.filter(isSignedByAccount),
    });
