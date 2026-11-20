import * as toml from 'toml';

import {
    getStellarTomlUrl,
    isCurrencyListedInStellarToml,
    toClassicAssetContract,
} from '@trezor/network-stellar/constants';
import stellarRuntime from '@trezor/network-stellar/runtime';
import type { StellarAssetRef } from '@trezor/network-stellar/types';
import { type Result, err, ok } from '@trezor/type-utils';
import { z } from '@trezor/zod';

import { publicApi, requestResult, stellarHorizonApi } from './api';
import { type StellarAddressError, resolveSorobanContracts } from './sorobanContracts';
import { stellarAccountSchema } from '../schemas';

const fetchIssuerAccount = stellarHorizonApi('/accounts/:issuer', {
    method: 'GET',
    schema: stellarAccountSchema,
});

const fetchStellarToml = (homeDomain: string) =>
    publicApi(getStellarTomlUrl(homeDomain), {
        method: 'GET',
        parseResponse: response => response.text(),
        schema: z.string(),
    })();

/**
 * Prepare resolving the Stellar addresses of a run: classic assets and the SACs wrapping them
 * normalize to `CODE-ISSUER`, a native contract token keeps its `C…` address. Every contract among
 * the addresses is resolved here, all at once, so a run asks the node once rather than per coin.
 */
export const createStellarAddressResolver = async (
    addresses: string[],
): Promise<(address: string) => Result<string, StellarAddressError>> => {
    const { isValidContractId, parseStellarAssetIdentifier } = await stellarRuntime();
    const sorobanContracts = await resolveSorobanContracts(addresses.filter(isValidContractId));

    return address => {
        const classicAsset = parseStellarAssetIdentifier(address);
        if (classicAsset) {
            return ok(toClassicAssetContract(classicAsset));
        }

        if (!isValidContractId(address)) {
            return err({ type: 'UNSUPPORTED_ADDRESS_FORMAT', address });
        }

        return (
            sorobanContracts.get(address) ??
            err({ type: 'LOOKUP_FAILED', reason: `Soroban contract ${address} was not resolved` })
        );
    };
};

/**
 * Why an asset carries no verified home domain.
 *
 * `NOT_PUBLISHED` is a verified answer: the issuer publishes no domain, or its `stellar.toml`
 * does not list the asset. `NOT_VERIFIABLE` means the check never happened, usually because the
 * issuer's own domain is unreachable. Both leave the field out, but only the first one is a
 * statement about the asset.
 */
type StellarHomeDomainError =
    { type: 'NOT_PUBLISHED' } | { type: 'NOT_VERIFIABLE'; reason: string };

const fetchStellarHomeDomain = async (
    issuer: string,
): Promise<Result<string, StellarHomeDomainError>> => {
    const result = await requestResult(() => fetchIssuerAccount({ routeParams: { issuer } }));

    if (!result.success) {
        return result.error.type === 'NOT_FOUND'
            ? err({ type: 'NOT_PUBLISHED' })
            : err({
                  type: 'NOT_VERIFIABLE',
                  reason: `Horizon account ${issuer}: ${result.error.reason}`,
              });
    }

    return result.payload.home_domain
        ? ok(result.payload.home_domain)
        : err({ type: 'NOT_PUBLISHED' });
};

/**
 * Verify that the issuer's `stellar.toml` lists the asset.
 *
 * @see https://centre.io/.well-known/stellar.toml
 */
const verifyStellarToml = async (
    homeDomain: string,
    asset: StellarAssetRef,
): Promise<Result<void, StellarHomeDomainError>> => {
    const result = await requestResult(() => fetchStellarToml(homeDomain));

    if (!result.success) {
        return result.error.type === 'NOT_FOUND'
            ? err({ type: 'NOT_PUBLISHED' })
            : err({
                  type: 'NOT_VERIFIABLE',
                  reason: `stellar.toml of ${homeDomain}: ${result.error.reason}`,
              });
    }

    let parsed: unknown;
    try {
        // TOML integers are 64-bit, so without `bigint` a large supply field like `max_number`
        // would fail the whole file even though only `code` and `issuer` are read.
        parsed = toml.parse(result.payload, { bigint: true });
    } catch (error) {
        return err({
            type: 'NOT_VERIFIABLE',
            reason: `stellar.toml of ${homeDomain} is malformed: ${error instanceof Error ? error.message : String(error)}`,
        });
    }

    return isCurrencyListedInStellarToml(parsed, asset) ? ok() : err({ type: 'NOT_PUBLISHED' });
};

/**
 * The home domain of a classic asset's issuer, read from Horizon and accepted only if that
 * domain's `stellar.toml` lists the asset, so the issuer vouches for it under its own domain.
 */
export const getStellarHomeDomain = async (
    contractAddress: string,
): Promise<Result<string, StellarHomeDomainError>> => {
    const { parseClassicAssetContract } = await stellarRuntime();
    // A native contract token has no issuer, so it has no home domain either.
    const asset = parseClassicAssetContract(contractAddress);
    if (!asset) {
        return err({ type: 'NOT_PUBLISHED' });
    }

    const homeDomain = await fetchStellarHomeDomain(asset.assetIssuer);
    if (!homeDomain.success) {
        return homeDomain;
    }

    const verified = await verifyStellarToml(homeDomain.payload, asset);

    return verified.success ? ok(homeDomain.payload) : err(verified.error);
};
