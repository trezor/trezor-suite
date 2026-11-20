import { Contract, type rpc, type xdr } from '@stellar/stellar-sdk';

import { arrayChunk } from '@trezor/utils';

import { groupContractDataByContract } from './decode';
import { STELLAR_RPC_MAX_LEDGER_KEYS, toClassicAssetContract } from '../../constants';
import type { StellarContractAsset, StellarRpcServer } from '../../types/rpc';
import { computeSorobanAssetContractId, isValidContractId, parseCanonicalAsset } from '../assets';
import { readLedgerMetadata } from '../soroban';

const readAssetContract = (
    contractId: string,
    instance: xdr.ScContractInstance,
): StellarContractAsset => {
    // The host sets the name of an asset contract: `CODE:ISSUER`, or `native` for XLM.
    const name = readLedgerMetadata(instance)?.name;
    if (name === undefined) {
        return { status: 'unreadable', reason: `asset contract ${contractId} has no name` };
    }

    const asset = parseCanonicalAsset(name);
    if (!asset) {
        return { status: 'unsupportedAsset', name };
    }

    // An asset contract's id is derived from its asset, so a name that does not derive the id was
    // misread, and the contract must not be taken for that asset.
    if (
        computeSorobanAssetContractId(toClassicAssetContract(asset)).sorobanAssetContractId !==
        contractId
    ) {
        return {
            status: 'unreadable',
            reason: `asset contract ${contractId} is named ${name}, whose contract id differs`,
        };
    }

    return { status: 'classicAsset', asset };
};

const readContractInstance = (
    contractId: string,
    entry: xdr.ContractDataEntry,
): StellarContractAsset => {
    if (entry.val.type !== 'scvContractInstance') {
        return { status: 'unreadable', reason: `contract ${contractId} has no instance` };
    }

    const instance = entry.val.value;

    // A Stellar Asset Contract wraps a classic asset; any other executable is a token of its own.
    return instance.executable.type === 'contractExecutableStellarAsset'
        ? readAssetContract(contractId, instance)
        : { status: 'contractToken' };
};

/**
 * Reads what each public-network Soroban contract is: the classic asset a Stellar Asset Contract
 * wraps, or a contract token of its own. One `getLedgerEntries` covers as many contracts as the
 * node accepts, and a failed request marks only its own contracts.
 */
export const readContractAssets = async (
    server: StellarRpcServer,
    contractIds: readonly string[],
): Promise<Map<string, StellarContractAsset>> => {
    const assets = new Map<string, StellarContractAsset>();
    const validIds: string[] = [];

    new Set(contractIds).forEach(contractId => {
        if (isValidContractId(contractId)) {
            validIds.push(contractId);
        } else {
            assets.set(contractId, { status: 'invalidContractId' });
        }
    });

    for (const chunk of arrayChunk(validIds, STELLAR_RPC_MAX_LEDGER_KEYS)) {
        let entries: rpc.Api.LedgerEntryResult[];

        try {
            // `getFootprint()` is the key of the contract's instance.
            ({ entries } = await server.getLedgerEntries(
                ...chunk.map(contractId => new Contract(contractId).getFootprint()),
            ));
        } catch (error) {
            const reason = error instanceof Error ? error.message : String(error);
            chunk.forEach(contractId =>
                assets.set(contractId, { status: 'requestFailed', reason }),
            );
            continue;
        }

        const contractData = groupContractDataByContract(entries);

        chunk.forEach(contractId => {
            const instance = contractData
                .get(contractId)
                ?.find(({ key }) => key.type === 'scvLedgerKeyContractInstance');

            assets.set(
                contractId,
                instance ? readContractInstance(contractId, instance) : { status: 'notFound' },
            );
        });
    }

    return assets;
};
