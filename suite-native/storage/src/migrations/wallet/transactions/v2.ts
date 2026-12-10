type TransactionStub = {
    symbol: string;
};

type AccountTransactionsType = {
    [x: string]: (TransactionStub | null | undefined)[];
};

export const migrateTransactionsBnbToBsc = (
    oldTransactions: AccountTransactionsType | undefined,
): AccountTransactionsType | undefined => {
    const newTransactions: AccountTransactionsType = {};

    for (const oldKey in oldTransactions) {
        const oldTxns = oldTransactions[oldKey];

        if (Array.isArray(oldTxns)) {
            const newKey = oldKey.replace('-bnb-', '-bsc-');
            newTransactions[newKey] = oldTxns.map(oldTxn =>
                oldTxn && typeof oldTxn.symbol === 'string'
                    ? {
                          ...oldTxn,
                          symbol: oldTxn.symbol.replace('bnb', 'bsc'),
                      }
                    : oldTxn,
            );
        }
    }

    return newTransactions;
};
