import {
    getDefinitionsVersionForFirmware,
    getEthereumDefinitionsBaseUrl,
} from '@trezor/connect-common';
import { getFirmwareVersionArray } from '@trezor/device-utils';
import type { EthereumNetworkSymbol } from '@trezor/network-ethereum-types';
import type {
    EnhancePrecomposedTransaction,
    GetDefinitionsChannelDep,
    PrecomposedTransactionFinal,
    PrecomposedTransactionFinalBumpFeeRbf,
    PrecomposedTransactionFinalCancelRbf,
} from '@trezor/network-module-suite-common-types';
import type { FetchDep } from '@trezor/type-utils';
import { BigNumber } from '@trezor/utils';

import {
    getEvmTransactionTextSignature,
    isEvmApprovalTxByTextSignature,
    isEvmYieldTxByTextSignature,
} from '../ethUtils';
import { getNetworkConfig } from '../networkConfig';

export type EthereumEnhancePrecomposedTransactionDeps = GetDefinitionsChannelDep & FetchDep;

export type EthereumEnhancePrecomposedTransaction =
    EnhancePrecomposedTransaction<EthereumNetworkSymbol>;

export const createEthereumEnhancePrecomposedTransaction =
    (deps: EthereumEnhancePrecomposedTransactionDeps): EthereumEnhancePrecomposedTransaction =>
    async (symbol, { formState, precomposedTransaction, device }) => {
        if ('unsignedTx' in precomposedTransaction) {
            return { precomposedTransaction };
        }

        let enhancedPrecomposedTransaction: PrecomposedTransactionFinal = precomposedTransaction;

        if (formState.rbfParams) {
            // A cancel (zero-value replace) tx is already tagged rbfType: 'cancel' by its own
            // compose step (e.g. useEthereumCancelTxCompose) — preserve that instead of always
            // relabeling as 'bump-fee', which mislabels the review modal/analytics for cancels.
            if (
                'rbfType' in precomposedTransaction &&
                precomposedTransaction.rbfType === 'cancel'
            ) {
                const enhancedCancelTx: PrecomposedTransactionFinalCancelRbf = {
                    ...precomposedTransaction,
                    rbfType: 'cancel',
                    prevTxid: formState.rbfParams.txid,
                };
                enhancedPrecomposedTransaction = enhancedCancelTx;
            } else {
                const enhancedBumpFeeTx: PrecomposedTransactionFinalBumpFeeRbf = {
                    ...precomposedTransaction,
                    rbfType: 'bump-fee',
                    prevTxid: formState.rbfParams.txid,
                    feeDifference: new BigNumber(precomposedTransaction.fee).toFixed(),
                    useNativeRbf: false,
                };
                enhancedPrecomposedTransaction = enhancedBumpFeeTx;
            }
        }

        // Contract calldata (e.g. DEX swap) must not carry `token` on the precomposed object:
        // signing uses prepareEthereumTransaction, which would replace calldata with an ERC-20
        // transfer if `token` is set.
        const sig = getEvmTransactionTextSignature(formState.transactionData);
        if (
            formState.transactionData &&
            !isEvmApprovalTxByTextSignature(sig) &&
            !isEvmYieldTxByTextSignature(sig)
        ) {
            const { token: _token, ...withoutToken } = enhancedPrecomposedTransaction;
            enhancedPrecomposedTransaction = withoutToken;
        }

        const { chainId } = getNetworkConfig(symbol);
        let isTokenKnown: boolean | undefined;
        if (enhancedPrecomposedTransaction.token?.contract && chainId) {
            // Probe the same definitions Connect will send to the device.
            const baseUrl = getEthereumDefinitionsBaseUrl(
                getDefinitionsVersionForFirmware(getFirmwareVersionArray(device) ?? undefined),
                deps.getDefinitionsChannel(),
            );
            isTokenKnown = await deps
                .fetch(
                    `${baseUrl}/chain-id/${chainId}/token-${enhancedPrecomposedTransaction.token.contract.substring(2).toLowerCase()}.dat`,
                    { method: 'HEAD' },
                )
                .then(response => response.ok)
                .catch(() => false);
        }

        return { precomposedTransaction: enhancedPrecomposedTransaction, isTokenKnown };
    };
