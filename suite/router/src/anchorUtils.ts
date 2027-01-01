import type { WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import { AccountTransactionBaseAnchor, type AnchorType, EarnAnchor } from './anchors';

const getTxIdFromAnchor = (anchor?: string): string => anchor?.split('/').pop() || '';

export const getTxAnchor = (txId?: string): AnchorType | undefined =>
    txId ? `${AccountTransactionBaseAnchor}/${txId}` : undefined;

/** Anchor of the row of a vault on the Earn dashboard. */
export const getEarnYieldRowAnchor = (vaultId: string): AnchorType =>
    `${EarnAnchor.Yield}/${vaultId}`;

export const isEarnYieldRowAnchor = (anchor?: string): boolean =>
    anchor?.startsWith(`${EarnAnchor.Yield}/`) ?? false;

export const findAnchorTransactionPage = (
    transactions: WalletAccountTransaction[],
    transactionsPerPage: number,
    anchor?: string,
) => {
    // 1 because pagination is indexed from 1
    if (!anchor) return 1;

    const txIdFromAnchor = getTxIdFromAnchor(anchor);
    const orderOfTx = transactions.findIndex(tx => tx?.txid === txIdFromAnchor);

    if (orderOfTx === -1) return 1;

    return Math.floor(orderOfTx / transactionsPerPage) + 1;
};
