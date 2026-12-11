type TransactionStub = {
    symbol: string;
};

type AccountTransactionsType = {
    [x: string]: (TransactionStub | null | undefined)[];
};

const deprecatedNetworks: string[] = ['dash', 'btg', 'nmc', 'vtc', 'dgb'];

export const migrateTransactionsDeprecateNetworks = (
    oldTransactions: AccountTransactionsType | undefined,
): AccountTransactionsType | undefined => {
    const newTransactions: AccountTransactionsType = {};

    for (const oldKey in oldTransactions) {
        const oldTxns = oldTransactions[oldKey];

        if (!Array.isArray(oldTxns)) continue;
        // Keep pagination placeholders, but drop accounts left with no real transactions.
        const newTxns = oldTxns.filter(
            txn =>
                !txn || typeof txn.symbol !== 'string' || !deprecatedNetworks.includes(txn.symbol),
        );
        if (newTxns.some(txn => txn !== null && txn !== undefined)) {
            newTransactions[oldKey] = newTxns;
        }
    }

    return newTransactions;
};
