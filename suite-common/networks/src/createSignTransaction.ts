import type { SignTransaction as ModuleSignTransaction } from '@trezor/network-module-suite-common-types';
import type { NetworkSymbol } from '@trezor/network-module-types';

import type { NetworkModuleRepositoryDep } from './NetworkModuleRepository';

export type SignTransactionDeps = NetworkModuleRepositoryDep;

export type SignTransaction = ModuleSignTransaction<NetworkSymbol>;

export type SignTransactionDep = {
    signTransaction: SignTransaction;
};

export const createSignTransaction =
    (deps: SignTransactionDeps): SignTransaction =>
    (symbol, params) =>
        deps.networkModuleRepository.get(symbol).signTransaction(symbol, params);

export const injectSignTransaction = (services: any): SignTransactionDep => ({
    signTransaction: services.networks.signTransaction,
});
