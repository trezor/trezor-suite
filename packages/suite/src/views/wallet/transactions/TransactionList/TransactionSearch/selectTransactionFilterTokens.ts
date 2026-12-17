import {
    type TokenDefinitionsRootState,
    isTokenDefinitionKnown,
    selectTokenDefinitions,
} from '@suite-common/token-definitions';
import { type Account } from '@suite-common/wallet-types';
import { isNftToken } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';

import { getTransactionFilterId } from '#src/utils/wallet/transactionFilters';

export type TransactionFilterToken = {
    networkSymbol: NetworkSymbol;
    contractAddress: string;
    symbol: string;
    name?: string;
};

const createMemoizedSelector = createWeakMapSelector.withTypes<TokenDefinitionsRootState>();

/**
 * The tokens of the accounts worth offering as a filter: those with a known definition, each
 * once. Unknown tokens are mostly spam, and their names may carry links.
 */
export const selectTransactionFilterTokens = createMemoizedSelector(
    [
        selectTokenDefinitions,
        (_state: TokenDefinitionsRootState, accounts: readonly Account[]) => accounts,
    ],
    (tokenDefinitions, accounts): TransactionFilterToken[] => {
        const tokensByFilterId = new Map<string, TransactionFilterToken>();

        accounts.forEach(({ symbol: networkSymbol, tokens = [] }) => {
            const coinDefinitions = tokenDefinitions?.[networkSymbol]?.coin?.data;

            tokens.forEach(token => {
                if (
                    token.symbol === undefined ||
                    isNftToken(token) ||
                    !isTokenDefinitionKnown(coinDefinitions, networkSymbol, token.contract)
                ) {
                    return;
                }

                const filterId = getTransactionFilterId({
                    kind: 'asset',
                    networkSymbol,
                    contractAddress: token.contract,
                });

                if (!tokensByFilterId.has(filterId)) {
                    tokensByFilterId.set(filterId, {
                        networkSymbol,
                        contractAddress: token.contract,
                        symbol: token.symbol,
                        name: token.name,
                    });
                }
            });
        });

        return returnStableArrayIfEmpty([...tokensByFilterId.values()]);
    },
);
