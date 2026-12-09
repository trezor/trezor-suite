import { exhaustive } from '@trezor/type-utils';

import { getBlockaidClient } from './client';
import {
    type NetworkTxSimulationResult,
    type SolanaMessageScanResponse,
    type StellarTxScanResponse,
    type TransactionScanResponse,
    type TxSimulationEVMResult,
    type TxSimulationSolanaResult,
    type TxSimulationStellarResult,
} from './types';
import {
    type GetTxSimulationParams,
    getEvmSimulationFailure,
    getSolanaSimulationFailure,
    getStellarSimulationFailure,
} from './utils';

const getEVMNeedsDisclaimer = (response: TransactionScanResponse): boolean =>
    response.validation?.result_type === 'Malicious' ||
    response.validation?.result_type === 'Warning' ||
    getEvmSimulationFailure(response) !== null;

const getSolanaNeedsDisclaimer = (response: SolanaMessageScanResponse): boolean =>
    response.result?.validation?.result_type === 'Malicious' ||
    response.result?.validation?.result_type === 'Warning' ||
    getSolanaSimulationFailure(response) !== null;

// Stellar has no envelope status; each half of the response reports its own.
const getStellarNeedsDisclaimer = (response: StellarTxScanResponse): boolean => {
    const { validation } = response;
    const resultType = validation && 'result_type' in validation ? validation.result_type : null;

    return (
        resultType === 'Malicious' ||
        resultType === 'Warning' ||
        validation?.status === 'Error' ||
        getStellarSimulationFailure(response) !== null
    );
};

export async function scanNetworkTx(
    input: GetTxSimulationParams,
): Promise<NetworkTxSimulationResult> {
    if (!input) {
        throw new Error('TX Simulation params are missing.');
    }

    const client = await getBlockaidClient();

    switch (input.method) {
        case 'ethereumSignTransaction':
        case 'ethereumSignTypedData': {
            const isChainSupported = Boolean(input.params.chain);
            const scanResult = await client.evm.jsonRpc.scan(input.params);

            const result: TxSimulationEVMResult = {
                ...scanResult,
                needsDisclaimer: getEVMNeedsDisclaimer(scanResult),
                isChainSupported,
            };

            return { method: input.method, payload: result } as const;
        }

        case 'solanaSignTransaction': {
            const scanResult = await client.solana.message.scan(input.params);

            const result: TxSimulationSolanaResult = {
                ...scanResult,
                needsDisclaimer: getSolanaNeedsDisclaimer(scanResult),
            };

            return { method: input.method, payload: result } as const;
        }

        case 'stellarSignTransaction': {
            const scanResult = await client.stellar.transaction.scan(input.params);

            const result: TxSimulationStellarResult = {
                ...scanResult,
                needsDisclaimer: getStellarNeedsDisclaimer(scanResult),
            };

            return { method: input.method, payload: result } as const;
        }

        default:
            return exhaustive(input);
    }
}
