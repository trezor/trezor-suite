import { toClassicAssetContract } from '@trezor/network-stellar/constants';
import stellarRuntime from '@trezor/network-stellar/runtime';
import type { StellarContractAsset } from '@trezor/network-stellar/types';
import { type Result, err, exhaustive, ok } from '@trezor/type-utils';
import { resolveAfter } from '@trezor/utils';

import {
    REQUEST_RETRIES,
    REQUEST_RETRY_BASE_DELAY_MS,
    REQUEST_TIMEOUT_MS,
    STELLAR_RPC_URL,
} from '../constants';

/**
 * Why a Stellar address has no definitions key.
 *
 * `CONTRACT_HAS_NO_ASSET` and `UNSUPPORTED_ADDRESS_FORMAT` are answers. `LOOKUP_FAILED` means the
 * node never gave one, which has to fail the build rather than drop the token.
 */
export type StellarAddressError =
    | { type: 'CONTRACT_HAS_NO_ASSET'; contractAddress: string }
    | { type: 'UNSUPPORTED_ADDRESS_FORMAT'; address: string }
    | { type: 'LOOKUP_FAILED'; reason: string };

export type SorobanContractResolution = Result<string, StellarAddressError>;

const toResolution = (
    contractId: string,
    asset: StellarContractAsset,
): SorobanContractResolution => {
    switch (asset.status) {
        case 'classicAsset':
            return ok(toClassicAssetContract(asset.asset));
        case 'contractToken':
            return ok(contractId);
        case 'notFound':
            return err({ type: 'CONTRACT_HAS_NO_ASSET', contractAddress: contractId });
        case 'unsupportedAsset':
            return err({ type: 'UNSUPPORTED_ADDRESS_FORMAT', address: asset.name });
        case 'invalidContractId':
            return err({ type: 'UNSUPPORTED_ADDRESS_FORMAT', address: contractId });
        case 'unreadable':
            return err({
                type: 'LOOKUP_FAILED',
                reason: `Soroban contract ${contractId}: ${asset.reason}`,
            });
        case 'requestFailed':
            return err({
                type: 'LOOKUP_FAILED',
                reason: `Soroban RPC ${STELLAR_RPC_URL}: ${asset.reason}`,
            });
        default:
            return exhaustive(asset);
    }
};

const contractsWithStatus = (
    assets: Map<string, StellarContractAsset>,
    status: StellarContractAsset['status'],
) =>
    Array.from(assets)
        .filter(([, asset]) => asset.status === status)
        .map(([contractId]) => contractId);

/**
 * Resolve Soroban contracts to their definitions keys, reading them from Trezor's own RPC node.
 *
 * A Stellar Asset Contract resolves to the `CODE-ISSUER` of the classic asset it wraps, any other
 * contract to its own address. Contracts the node did not answer for are asked about again.
 */
export const resolveSorobanContracts = async (
    contractIds: readonly string[],
): Promise<Map<string, SorobanContractResolution>> => {
    const { getStellarRpcServer, readContractAssets } = await stellarRuntime();
    const server = getStellarRpcServer(STELLAR_RPC_URL, undefined, REQUEST_TIMEOUT_MS);
    const assets = await readContractAssets(server, contractIds);

    for (let attempt = 1; attempt <= REQUEST_RETRIES; attempt++) {
        const unanswered = contractsWithStatus(assets, 'requestFailed');
        if (!unanswered.length) break;

        const waitFor = REQUEST_RETRY_BASE_DELAY_MS * 3 ** (attempt - 1);
        console.warn(
            `Soroban RPC did not answer for ${unanswered.length} contract(s), retrying in ${waitFor} ms.`,
        );
        await resolveAfter(waitFor);

        (await readContractAssets(server, unanswered)).forEach((asset, contractId) =>
            assets.set(contractId, asset),
        );
    }

    // No entry usually means the contract was never deployed, but an archived one may read the same,
    // so the ones left out are listed for a person to check.
    const withoutEntry = contractsWithStatus(assets, 'notFound');
    if (withoutEntry.length) {
        console.warn(
            `${withoutEntry.length} Soroban contract(s) have no ledger entry and are left out: ${withoutEntry.join(', ')}`,
        );
    }

    return new Map(
        Array.from(assets, ([contractId, asset]) => [contractId, toResolution(contractId, asset)]),
    );
};
