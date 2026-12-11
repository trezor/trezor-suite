import { type AccountAddress, validatePath } from '@trezor/connect-common';
import { getOutputScriptType } from '@trezor/network-bitcoin/constants';
import type { RbfTransactionParamsBitcoin } from '@trezor/network-module-suite-common-types';
import type { MessagesSchema as PROTO } from '@trezor/protobuf';

// A payment back to the original change address (e.g. bumping a cancel transaction) has to be signed
// as that change output, because the firmware refuses new external outputs in a replacement.
const toOrigChangeOutput = (
    output: PROTO.TxOutputType,
    changeAddress?: AccountAddress,
): PROTO.TxOutputType => {
    if (!changeAddress || output.address_n || output.address !== changeAddress.address) {
        return output;
    }

    const addressN = validatePath(changeAddress.path);
    const scriptType = getOutputScriptType(addressN);
    if (!scriptType) return output;

    return { address_n: addressN, amount: output.amount, script_type: scriptType };
};

export const restoreOrigOutputsOrder = (
    outputs: PROTO.TxOutputType[],
    origOutputs: RbfTransactionParamsBitcoin['outputs'],
    origTxid: string,
    changeAddress?: AccountAddress,
): PROTO.TxOutputType[] => {
    const usedIndex: number[] = []; // collect used indexes to avoid duplicates

    return outputs
        .map(output => toOrigChangeOutput(output, changeAddress))
        .map(output => {
            const index = origOutputs.findIndex((prevOutput, i) => {
                if (usedIndex.includes(i)) return false;
                if (prevOutput.type === 'opreturn' && output.script_type === 'PAYTOOPRETURN')
                    return true;
                if (prevOutput.type === 'change' && output.address_n) return true;
                if (prevOutput.type === 'payment' && output.address === prevOutput.address)
                    return true;

                return false;
            });
            if (index >= 0) {
                usedIndex.push(index);

                return { ...output, orig_index: index, orig_hash: origTxid };
            }

            return output;
        })
        .sort((a, b) => {
            if (typeof a.orig_index === 'undefined' && typeof b.orig_index === 'undefined')
                return 0;
            if (typeof b.orig_index === 'undefined') return -1;
            if (typeof a.orig_index === 'undefined') return 1;

            return a.orig_index - b.orig_index;
        });
};
