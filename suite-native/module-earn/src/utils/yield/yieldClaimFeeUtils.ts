import { fromGwei } from '@trezor/network-ethereum-suite-common';
import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';

type YieldClaimFee = {
    gasLimit: string;
} & (
    | {
          gasPrice?: never;
          maxFeePerGas: string;
          maxPriorityFeePerGas: string;
      }
    | {
          gasPrice: string;
          maxFeePerGas?: never;
          maxPriorityFeePerGas?: never;
      }
);

export const getYieldClaimFee = (feePreview: PrecomposedTransactionFinal): YieldClaimFee | null => {
    if (!feePreview.feeLimit) {
        return null;
    }

    if (feePreview.maxFeePerGas && feePreview.maxPriorityFeePerGas) {
        return {
            gasLimit: feePreview.feeLimit,
            maxFeePerGas: fromGwei(feePreview.maxFeePerGas).toWei(),
            maxPriorityFeePerGas: fromGwei(feePreview.maxPriorityFeePerGas).toWei(),
        };
    }

    if (feePreview.feePerByte) {
        return {
            gasLimit: feePreview.feeLimit,
            gasPrice: fromGwei(feePreview.feePerByte).toWei(),
        };
    }

    return null;
};
