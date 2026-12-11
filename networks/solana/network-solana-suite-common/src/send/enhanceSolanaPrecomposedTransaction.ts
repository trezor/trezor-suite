import { getProductionDefinitionsUrl } from '@trezor/connect-common';
import type { EnhancePrecomposedTransaction } from '@trezor/network-module-suite-common-types';
import type { SolanaNetworkSymbol } from '@trezor/network-solana-types';
import type { FetchDep } from '@trezor/type-utils';

export type SolanaEnhancePrecomposedTransactionDeps = FetchDep;

export type SolanaEnhancePrecomposedTransaction =
    EnhancePrecomposedTransaction<SolanaNetworkSymbol>;

export const createSolanaEnhancePrecomposedTransaction =
    (deps: SolanaEnhancePrecomposedTransactionDeps): SolanaEnhancePrecomposedTransaction =>
    async (_symbol, { precomposedTransaction }) => {
        if ('unsignedTx' in precomposedTransaction || !precomposedTransaction.token?.contract) {
            return { precomposedTransaction };
        }

        const tokenDefinitionUrl = `${getProductionDefinitionsUrl(1)}/solana/token/${precomposedTransaction.token.contract}.dat`;
        const isTokenKnown = await deps
            .fetch(tokenDefinitionUrl, { method: 'HEAD' })
            .then(response => response.ok)
            .catch(() => false);

        return { precomposedTransaction, isTokenKnown };
    };
