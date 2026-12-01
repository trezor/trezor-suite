// origin: https://github.com/trezor/connect/blob/develop/src/js/core/methods/tx/outputs.js

import type {
    BitcoinNetworkInfo,
    ComposeOutput,
    ComposeResultFinal,
    PROTO,
    ProtoWithDerivationPath,
} from '@trezor/connect-common';
import { ERRORS } from '@trezor/connect-common/src/constants';
import type { ComposeOutput as ComposeOutputBase, Network } from '@trezor/utxo-lib';
import { address as BitcoinJsAddress, payments as BitcoinJsPayments } from '@trezor/utxo-lib';

import { isValidAddress } from '../../utils/addressUtils';
import { convertMultisigPubKey } from '../../utils/hdnodeUtils';
import { fixPath, getHDPath, getOutputScriptType } from '../../utils/pathUtils';
import { validateParams } from '../common/paramsValidator';

/** *****
 * SignTransaction: validation
 ****** */
export const validateTrezorOutputs = (
    outputs: ProtoWithDerivationPath<PROTO.TxOutputType>[],
    coinInfo: BitcoinNetworkInfo,
): PROTO.TxOutputType[] => {
    const trezorOutputs = outputs
        .map(o => fixPath(o))
        .map(o => convertMultisigPubKey(coinInfo.network, o));

    trezorOutputs.forEach(output => {
        validateParams(output, [
            { name: 'address_n', type: 'array' },
            { name: 'address', type: 'string' },
            { name: 'amount', type: 'uint' },
            { name: 'op_return_data', type: 'string' },
            { name: 'script_type', type: 'string' },
            { name: 'multisig', type: 'object' },
        ]);

        if (
            Object.prototype.hasOwnProperty.call(output, 'address_n') &&
            Object.prototype.hasOwnProperty.call(output, 'address')
        ) {
            throw ERRORS.TypedError(
                'Method_InvalidParameter',
                'Cannot use address and address_n in one output',
            );
        }

        if (output.address_n && !output.script_type) {
            output.script_type = getOutputScriptType(output.address_n);
        }

        if ('address' in output && typeof output.address === 'string') {
            const externalOutput = output as { address: string; script_type?: string };
            if (!externalOutput.script_type) {
                externalOutput.script_type = 'PAYTOADDRESS';
            } else if (externalOutput.script_type !== 'PAYTOADDRESS') {
                throw ERRORS.TypedError(
                    'Method_InvalidParameter',
                    `External output (with address) must use script_type PAYTOADDRESS, got ${externalOutput.script_type}`,
                );
            }
            if (!isValidAddress(externalOutput.address, coinInfo)) {
                throw ERRORS.TypedError(
                    'Method_InvalidParameter',
                    `Invalid ${coinInfo.label} output address ${externalOutput.address}`,
                );
            }
        }
    });

    return trezorOutputs;
};

// Firmware never treats PAYTOSCRIPTHASH as change and takes SPENDMULTISIG for SPENDADDRESS.
const CHANGE_OUTPUT_INPUT_SCRIPT_TYPES: Record<
    PROTO.ChangeOutputScriptType,
    PROTO.InternalInputScriptType | undefined
> = {
    PAYTOADDRESS: 'SPENDADDRESS',
    PAYTOSCRIPTHASH: undefined,
    PAYTOMULTISIG: 'SPENDADDRESS',
    PAYTOWITNESS: 'SPENDWITNESS',
    PAYTOP2SHWITNESS: 'SPENDP2SHWITNESS',
    PAYTOTAPROOT: 'SPENDTAPROOT',
};
const MAX_CHANGE_CHAIN = 1;
const MAX_CHANGE_ADDRESS_INDEX = 1_000_000;

const getAccountPath = (path: number[]) =>
    path.length > 2 ? path.slice(0, -2).join('/') : undefined;

const getCommonValue = <T>(values: T[]) => (new Set(values).size === 1 ? values[0] : undefined);

/**
 * Returns the outputs the device recognizes as change and leaves out of the total it shows.
 * Multisig change is not recognized here, so a total based on it can exceed the device's total
 * but never fall below it.
 */
export const getChangeOutputs = (inputs: PROTO.TxInputType[], outputs: PROTO.TxOutputType[]) => {
    const internalInputs = inputs.filter(input => input.script_type !== 'EXTERNAL');
    const accountPath = getCommonValue(
        internalInputs.map(input => getAccountPath(input.address_n)),
    );
    const inputScriptType = getCommonValue(
        internalInputs.map(input => {
            const scriptType = input.script_type ?? 'SPENDADDRESS';

            return scriptType === 'SPENDMULTISIG' ? 'SPENDADDRESS' : scriptType;
        }),
    );
    if (!accountPath || !inputScriptType || internalInputs.some(input => input.multisig)) {
        return [];
    }

    return outputs.filter(output => {
        if (!output.address_n || output.multisig) return false;

        const [chain = Infinity, index = Infinity] = output.address_n.slice(-2);

        return (
            getAccountPath(output.address_n) === accountPath &&
            CHANGE_OUTPUT_INPUT_SCRIPT_TYPES[output.script_type ?? 'PAYTOADDRESS'] ===
                inputScriptType &&
            chain <= MAX_CHANGE_CHAIN &&
            index <= MAX_CHANGE_ADDRESS_INDEX
        );
    });
};

/** *****
 * ComposeTransaction: validation
 ****** */
export const validateHDOutput = (
    output: ComposeOutput,
    coinInfo: BitcoinNetworkInfo,
): ComposeOutputBase => {
    const validateAddress = (address?: string) => {
        if (!address || !isValidAddress(address, coinInfo)) {
            throw ERRORS.TypedError(
                'Method_InvalidParameter',
                `Invalid ${coinInfo.label} output address format`,
            );
        }
    };

    switch (output.type) {
        case 'opreturn':
            validateParams(output, [{ name: 'dataHex', type: 'string' }]);

            return {
                type: 'opreturn',
                dataHex: output.dataHex,
            };

        case 'send-max':
            validateParams(output, [{ name: 'address', type: 'string', required: true }]);
            validateAddress(output.address);

            return {
                type: 'send-max',
                address: output.address,
            };

        case 'payment-noaddress':
            validateParams(output, [{ name: 'amount', type: 'uint', required: true }]);

            return {
                type: 'payment-noaddress',
                amount: output.amount,
            };

        case 'send-max-noaddress':
            return {
                type: 'send-max-noaddress',
            };

        default:
            validateParams(output, [
                { name: 'amount', type: 'uint', required: true },
                { name: 'address', type: 'string', required: true },
            ]);
            validateAddress(output.address);

            return {
                type: 'payment',
                address: output.address,
                amount: output.amount,
            };
    }
};

/** *****
 * Transform the result of @trezor/utxo-lib `composeTx` to Trezor protobuf
 ****** */
export const outputToTrezor = (
    output: ComposeResultFinal['outputs'][number],
): PROTO.TxOutputType => {
    if (output.type === 'opreturn') {
        return {
            amount: '0',
            op_return_data: output.dataHex,
            script_type: 'PAYTOOPRETURN',
        };
    }

    if (output.type === 'change') {
        const address_n = getHDPath(output.path);

        return {
            address_n,
            amount: output.amount,
            script_type: getOutputScriptType(address_n),
        };
    }

    return {
        address: output.address,
        amount: output.amount,
        script_type: 'PAYTOADDRESS',
    };
};

export const parseOutputScript = (output: Buffer, network?: Network) => {
    try {
        const address = BitcoinJsAddress.fromOutputScript(output, network);

        return { type: 'address', address } as const;
    } catch {
        try {
            const { data: embedScript } = BitcoinJsPayments.embed({ output }, { validate: true });
            // `embed.data` already excludes the OP_RETURN opcode. Trezor's PAYTOOPRETURN carries a
            // single data blob, so anything other than exactly one push cannot be represented
            // faithfully — treat it as unknown rather than silently dropping the extra pushes.
            const [chunk, ...rest] = embedScript ?? [];
            if (!chunk || rest.length > 0) {
                return { type: 'unknown' } as const;
            }

            return { type: 'data', data: chunk.toString('hex') } as const;
        } catch {
            return { type: 'unknown' } as const;
        }
    }
};
