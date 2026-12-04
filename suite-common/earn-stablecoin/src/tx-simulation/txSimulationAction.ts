import {
    Number,
    String,
    Unknown,
    getOrThrow,
    literal,
    object,
    record,
    union,
} from '@evolu/common';

import { parseUnsignedEvmTransactionForSigning } from '@suite-common/earn-stablecoin-api';
import { EvmHexString } from '@suite-common/schemas/src/evm';
import { getNetwork, getSupportedNetworks, networksCollection } from '@suite-common/wallet-config';
import { type AccountKey, type TxSimulationMethod } from '@suite-common/wallet-types';
import { type EthereumSignTransaction } from '@trezor/connect-common';
import { createOneOf } from '@trezor/form-validation';

// Callers pass their whole account.
const PartialAccount = object(
    {
        key: String,
        networkType: createOneOf(networksCollection.map(n => n.networkType)),
        // TODO(#30572): Build this schema from selected network symbols at validation time.
        // Module initialization runs before the Redux network metadata is available.
        symbol: createOneOf(getSupportedNetworks()),
        descriptor: String,
        path: String,
    },
    record(String, Unknown),
);

const claimUnsignedTxBase = {
    to: EvmHexString,
    data: EvmHexString,
    chainId: Number,
    gasLimit: String,
    nonce: union(Number, String),
};

const StablecoinYieldTxSimulationParams = union(
    object({
        flow: union('deposit', 'withdraw', 'redeem', 'wrap', 'unwrap'),
        account: PartialAccount,
        unsignedTx: String,
    }),
    object({
        flow: literal('claim'),
        account: PartialAccount,
        unsignedTx: union(
            object({
                ...claimUnsignedTxBase,
                maxFeePerGas: String,
                maxPriorityFeePerGas: String,
            }),
            object({
                ...claimUnsignedTxBase,
                gasPrice: String,
            }),
        ),
    }),
);

export type StablecoinYieldTxSimulationParams = typeof StablecoinYieldTxSimulationParams.Output;

function composeUnsignedEvmTx(
    params: StablecoinYieldTxSimulationParams,
): EthereumSignTransaction['transaction'] {
    switch (params.flow) {
        case 'deposit':
        case 'redeem':
        case 'withdraw':
        case 'wrap':
        case 'unwrap': {
            const transaction = parseUnsignedEvmTransactionForSigning(params.unsignedTx);
            if (!transaction) {
                throw new Error('Invalid unsigned transaction');
            }
            const {
                to,
                value = '0x0',
                data,
                chainId,
                gasLimit,
                maxFeePerGas = '0x0',
                maxPriorityFeePerGas = '0x0',
                nonce,
            } = transaction;

            return {
                to,
                value,
                data,
                chainId,
                gasLimit,
                maxFeePerGas,
                maxPriorityFeePerGas,
                nonce,
            };
        }

        case 'claim': {
            const { to, data, chainId, gasLimit, nonce } = params.unsignedTx;
            const feeFields =
                'gasPrice' in params.unsignedTx
                    ? { gasPrice: params.unsignedTx.gasPrice }
                    : {
                          maxFeePerGas: params.unsignedTx.maxFeePerGas,
                          maxPriorityFeePerGas: params.unsignedTx.maxPriorityFeePerGas,
                      };

            return {
                to,
                value: '0x0',
                data,
                chainId,
                gasLimit,
                ...feeFields,
                nonce: nonce.toString(),
            };
        }
    }
}

export function composeStablecoinYieldTxSimulationAction(
    unknownParams: unknown,
    sourceOrigin: string,
) {
    try {
        const parsedParams = getOrThrow(StablecoinYieldTxSimulationParams.fromUnknown(unknownParams));
        const unsignedTx = composeUnsignedEvmTx(parsedParams);
        const { account } = parsedParams;
        const network = getNetwork(account.symbol);

        switch (network.networkType) {
            case 'ethereum': {
                return {
                    accountKey: account.key as AccountKey,
                    action: {
                        method: 'ethereumSignTransaction',
                        fromAddress: account.descriptor,
                        sourceOrigin,
                        payload: {
                            path: account.path,
                            transaction: unsignedTx,
                        },
                    } satisfies TxSimulationMethod<'ethereumSignTransaction'>,
                };
            }

            default:
                throw new Error(`Unsupported network type: ${network.networkType}`);
        }
    } catch (error) {
        console.error(error);

        return null;
    }
}
