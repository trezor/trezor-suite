import type { WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

const isPending = (tx: Pick<WalletAccountTransaction, 'blockHeight' | 'solanaSpecific'>) => {
    if (tx && tx.solanaSpecific?.status === 'confirmed') {
        return false;
    }

    return !!tx && (!tx.blockHeight || tx.blockHeight < 0);
};

// isAccountOwned is set by enhanceVinVout at transform time; the descriptor comparison is the
// fallback for records where it is absent, and is case-insensitive because EVM addresses reach us in
// mixed EIP-55 casing (cf. isOutgoing in blockchain-link-utils).
const isSignedByAccount = (tx: Pick<WalletAccountTransaction, 'details' | 'descriptor'>) =>
    !!tx.details?.vin?.some(
        vin =>
            vin.isAccountOwned ||
            vin.addresses?.some(address => address.toLowerCase() === tx.descriptor.toLowerCase()),
    );

export type EvmNonceInfo = {
    confirmedNonce: number;
    nextNonce: number;
    pendingNonces: number[];
    // The account's own locally-known confirmed nonces. Exposed so a 'superseded' reading can be
    // corroborated against a real confirmed tx at that nonce (see getPendingEvmNonceStatus) rather
    // than inferred from a scalar confirmedNonce that can transiently run ahead of the tx list.
    confirmedNonces: number[];
};

export const getOwnEvmNonceSets = (transactions: readonly WalletAccountTransaction[]) => {
    const ownNonceTxs = transactions.filter(isSignedByAccount);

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

export const getEvmNonceInfo = (
    accountNonce: number,
    transactions: readonly WalletAccountTransaction[],
): EvmNonceInfo => {
    const { confirmedNonces, pendingNonceSet } = getOwnEvmNonceSets(transactions);

    let effectiveAccountNonce = accountNonce;
    while (confirmedNonces.has(effectiveAccountNonce)) effectiveAccountNonce += 1;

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

export const getEvmNonceInfoFromConfirmedNonce = (
    confirmedNonce: number,
    transactions: readonly WalletAccountTransaction[],
): EvmNonceInfo => {
    const { confirmedNonces, pendingNonceSet } = getOwnEvmNonceSets(transactions);

    let nextNonce = confirmedNonce;
    while (pendingNonceSet.has(nextNonce) || confirmedNonces.has(nextNonce)) nextNonce += 1;

    return {
        confirmedNonce,
        nextNonce,
        pendingNonces: [...pendingNonceSet],
        confirmedNonces: [...confirmedNonces],
    };
};
