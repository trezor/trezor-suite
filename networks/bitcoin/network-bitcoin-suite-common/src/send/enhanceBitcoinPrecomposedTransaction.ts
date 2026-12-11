import type { BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import type {
    EnhancePrecomposedTransaction,
    PrecomposedTransactionFinalBumpFeeRbf,
    PrecomposedTransactionFinalCancelRbf,
} from '@trezor/network-module-suite-common-types';
import { BigNumber } from '@trezor/utils';

export type BitcoinEnhancePrecomposedTransaction =
    EnhancePrecomposedTransaction<BitcoinNetworkSymbol>;

export const enhanceBitcoinPrecomposedTransaction: BitcoinEnhancePrecomposedTransaction = (
    _symbol,
    { formState, precomposedTransaction },
) => {
    if ('unsignedTx' in precomposedTransaction || !formState.rbfParams) {
        return Promise.resolve({ precomposedTransaction });
    }

    // A cancel (zero-value replace) tx is already tagged rbfType: 'cancel' by its own compose step;
    // preserve that instead of relabeling as 'bump-fee'.
    if ('rbfType' in precomposedTransaction && precomposedTransaction.rbfType === 'cancel') {
        const enhancedCancelTx: PrecomposedTransactionFinalCancelRbf = {
            ...precomposedTransaction,
            rbfType: 'cancel',
            prevTxid: formState.rbfParams.txid,
        };

        return Promise.resolve({ precomposedTransaction: enhancedCancelTx });
    }

    const enhancedBumpFeeTx: PrecomposedTransactionFinalBumpFeeRbf = {
        ...precomposedTransaction,
        rbfType: 'bump-fee',
        prevTxid: formState.rbfParams.txid,
        feeDifference: new BigNumber(precomposedTransaction.fee)
            .minus(formState.rbfParams.type === 'bitcoin' ? formState.rbfParams.baseFee : 0)
            .toFixed(),
        useNativeRbf: true,
    };

    return Promise.resolve({ precomposedTransaction: enhancedBumpFeeTx });
};
