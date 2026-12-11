import type { DefinitionsChannel } from '@trezor/connect-common';
import type { PartialDevice } from '@trezor/device-utils';
import type { NetworkSymbol } from '@trezor/network-module-types';

import type { GeneralPrecomposedTransactionFinal, RbfTransactionParams } from '../transaction';

export type EnhancePrecomposedTransactionFormState = {
    transactionData?: string;
    rbfParams?: RbfTransactionParams;
};

export type EnhancePrecomposedTransactionParams = {
    formState: EnhancePrecomposedTransactionFormState;
    precomposedTransaction: GeneralPrecomposedTransactionFinal;
    device: PartialDevice;
};

export type EnhancePrecomposedTransactionResult = {
    precomposedTransaction: GeneralPrecomposedTransactionFinal;
    isTokenKnown?: boolean;
};

export type GetDefinitionsChannel = () => DefinitionsChannel | undefined;
export type GetDefinitionsChannelDep = {
    getDefinitionsChannel: GetDefinitionsChannel;
};

/** @serviceContract */
export type EnhancePrecomposedTransaction<TNetworkSymbol extends string = NetworkSymbol> = (
    symbol: TNetworkSymbol,
    params: EnhancePrecomposedTransactionParams,
) => Promise<EnhancePrecomposedTransactionResult>;
