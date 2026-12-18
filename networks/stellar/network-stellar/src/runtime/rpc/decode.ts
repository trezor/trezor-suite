import { Address, StrKey, type rpc, scValToNative, xdr } from '@stellar/stellar-sdk';

import type { StellarTrustline } from '../../types/account';

/** The native-balance half of an `AccountEntry`, with every amount in stroops. */
export type DecodedAccountEntry = {
    balance: string;
    sequence: string;
    numSubEntries: number;
    numSponsoring: number;
    numSponsored: number;
    sellingLiabilities: string;
};

export type DecodedLedgerHeader = {
    baseReserve: string;
    baseFee: string;
    ledgerVersion: number;
};

const NO_EXTENSIONS = { sellingLiabilities: '0', numSponsoring: 0, numSponsored: 0 };

// Liabilities live in the v1 extension, sponsorship counters in the v2 extension nested in it.
const decodeAccountExtensions = (entry: xdr.AccountEntry) => {
    const { ext } = entry;

    if (ext.type !== 'v1') {
        return NO_EXTENSIONS;
    }

    const { v1 } = ext;
    const sellingLiabilities = v1.liabilities.selling.toString();
    const v1Ext = v1.ext;

    if (v1Ext.type !== 'v2') {
        return { ...NO_EXTENSIONS, sellingLiabilities };
    }

    const { v2 } = v1Ext;

    return {
        sellingLiabilities,
        numSponsoring: v2.numSponsoring,
        numSponsored: v2.numSponsored,
    };
};

export const decodeAccountEntry = (data: xdr.LedgerEntryData): DecodedAccountEntry | undefined => {
    if (data.type !== 'account') {
        return undefined;
    }

    const entry = data.account;

    return {
        balance: entry.balance.toString(),
        sequence: entry.seqNum.toString(),
        numSubEntries: entry.numSubEntries,
        ...decodeAccountExtensions(entry),
    };
};

// Asset codes are NUL-padded on the wire; a trailing-NUL regex would backtrack quadratically.
const decodeAssetCode = (assetCode: string | Buffer) => {
    const code = typeof assetCode === 'string' ? assetCode : assetCode.toString('utf8');
    const padding = code.indexOf('\0');

    return padding === -1 ? code : code.slice(0, padding);
};

export const decodeTrustlineEntry = (data: xdr.LedgerEntryData): StellarTrustline | undefined => {
    // The union arm is spelled `trustline` while its accessor is `trustLine`; mismatching the
    // two silently drops every trustline instead of failing.
    if (data.type !== 'trustline') {
        return undefined;
    }

    const entry = data.trustLine;
    const { asset } = entry;

    // Liquidity-pool shares are trustlines as well, but they are not an asset Suite can render.
    if (asset.type === 'assetTypeCreditAlphanum4') {
        return {
            assetCode: decodeAssetCode(Buffer.from(asset.alphaNum4.assetCode.value)),
            assetIssuer: StrKey.encodeEd25519PublicKey(asset.alphaNum4.issuer.ed25519.value),
            balance: entry.balance.toString(),
        };
    }

    if (asset.type === 'assetTypeCreditAlphanum12') {
        return {
            assetCode: decodeAssetCode(Buffer.from(asset.alphaNum12.assetCode.value)),
            assetIssuer: StrKey.encodeEd25519PublicKey(asset.alphaNum12.issuer.ed25519.value),
            balance: entry.balance.toString(),
        };
    }

    return undefined;
};

/**
 * `scValToNative` for values read from the network, `undefined` when they cannot be converted.
 * The SDK throws on a map whose keys collide once converted, such as `u32 1` and `symbol "1"`,
 * and any contract can store or emit one.
 */
export const tryScValToNative = (value: xdr.ScVal): unknown => {
    try {
        return scValToNative(value);
    } catch {
        return undefined;
    }
};

export const decodeLedgerHeader = (headerXdr: string): DecodedLedgerHeader => {
    const header = xdr.LedgerHeader.fromXdr(headerXdr, 'base64');

    return {
        baseReserve: header.baseReserve.toString(),
        baseFee: header.baseFee.toString(),
        ledgerVersion: header.ledgerVersion,
    };
};

/**
 * The contract data entries of a `getLedgerEntries` answer, grouped by the contract they belong to.
 * Entries come back unordered and without the misses, so they are matched by contract, not slot.
 */
export const groupContractDataByContract = (entries: rpc.Api.LedgerEntryResult[]) => {
    const byContract = new Map<string, xdr.ContractDataEntry[]>();

    entries.forEach(({ val }) => {
        if (val.type !== 'contractData') return;

        const contract = Address.fromScAddress(val.value.contract).toString();
        const contractData = byContract.get(contract) ?? [];

        contractData.push(val.value);
        byContract.set(contract, contractData);
    });

    return byContract;
};
