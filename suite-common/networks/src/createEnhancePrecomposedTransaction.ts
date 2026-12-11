import type { EnhancePrecomposedTransaction as ModuleEnhancePrecomposedTransaction } from '@trezor/network-module-suite-common-types';
import type { NetworkSymbol } from '@trezor/network-module-types';

import type { NetworkModuleRepositoryDep } from './NetworkModuleRepository';

export type EnhancePrecomposedTransactionDeps = NetworkModuleRepositoryDep;

export type EnhancePrecomposedTransaction = ModuleEnhancePrecomposedTransaction<NetworkSymbol>;

export type EnhancePrecomposedTransactionDep = {
    enhancePrecomposedTransaction: EnhancePrecomposedTransaction;
};

export const createEnhancePrecomposedTransaction =
    (deps: EnhancePrecomposedTransactionDeps): EnhancePrecomposedTransaction =>
    (symbol, params) => {
        const enhance = deps.networkModuleRepository.get(symbol).enhancePrecomposedTransaction;
        if (!enhance) {
            return Promise.resolve({ precomposedTransaction: params.precomposedTransaction });
        }

        return enhance(symbol, params);
    };

export const injectEnhancePrecomposedTransaction = (services: {
    networks: EnhancePrecomposedTransactionDep;
}): EnhancePrecomposedTransactionDep => ({
    enhancePrecomposedTransaction: services.networks.enhancePrecomposedTransaction,
});
