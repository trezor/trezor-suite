import { base58, bech32 } from '@scure/base';
import type { decode } from 'cbor';
import crc32 from 'crc/calculators/crc32';

import type { CardanoAddress, CardanoNetworkSymbol } from '@trezor/network-cardano-types';
import { type AddressValidator, addressType } from '@trezor/network-module-suite-common-types';

type NetworkEnvironment = 'prod' | 'testnet' | 'regtest' | 'stake';

const CARDANO_HRP: Record<string, string> = { prod: 'addr', testnet: 'addr_test', stake: 'stake' };

const getNetworkEnvironment = (address: string): NetworkEnvironment => {
    if (address.startsWith('stake')) {
        return 'stake';
    }
    if (address.startsWith('addr_test')) {
        return 'testnet';
    }

    return 'prod';
};

/**
 * `cbor` only decodes legacy (Byron) addresses and is too heavy for the initial bundle,
 * so it loads in the background while validation stays synchronous:
 * until it arrives, a legacy address does not validate.
 */
let cborDecode: typeof decode | undefined;
let cborDecodeLoading: Promise<void> | undefined;

const loadCborDecode = async () => {
    try {
        // cbor is CommonJS, so native Node ESM exposes `decode` only on the default export.
        const { default: cbor } = await import('cbor');
        cborDecode = cbor.decode;
    } catch {
        // Not cached on failure, so the next legacy address downloads it again.
        cborDecodeLoading = undefined;
    }
};

/**
 * Loads the legacy address decoder ahead of the first validation, which cannot wait for it.
 */
export const preloadCborDecode = () => {
    cborDecodeLoading ??= loadCborDecode();

    return cborDecodeLoading;
};

function getDecoded(address: string): any {
    try {
        const decoded = base58.decode(address);
        if (!cborDecode) {
            preloadCborDecode();

            return null;
        }

        return cborDecode(new Uint8Array(decoded).buffer);
    } catch {
        return null;
    }
}

function isValidLegacyAddress(address: string): boolean {
    const decoded = getDecoded(address);
    if (!decoded || !Array.isArray(decoded) || decoded.length !== 2) {
        return false;
    }

    const tagged = decoded[0];
    const taggedValue = tagged?.value;
    const validCrc = decoded[1];
    if (
        taggedValue === null ||
        typeof taggedValue === 'undefined' ||
        typeof validCrc !== 'number'
    ) {
        return false;
    }
    // Coerce signed crc32 output to unsigned to match the CBOR-decoded checksum.
    const crc = crc32(taggedValue) >>> 0;

    return crc === validCrc;
}

function isValidBech32Address(address: string, network: NetworkEnvironment): boolean {
    const hrp = CARDANO_HRP[network];
    if (!hrp) {
        return false;
    }

    let dec;
    try {
        dec = bech32.decode(address as `${string}1${string}`, network === 'prod' ? 103 : 108);
    } catch {
        return false;
    }

    if (dec.prefix !== hrp || dec.words.length < 1) {
        return false;
    }

    const [firstWord] = dec.words;
    if (firstWord === undefined || (firstWord > 16 && network !== 'stake')) {
        return false;
    }

    return true;
}

export const isAddressValid = (
    _symbol: CardanoNetworkSymbol,
    address: string,
): address is CardanoAddress => {
    const resolvedNetwork = getNetworkEnvironment(address);

    return isValidLegacyAddress(address) || isValidBech32Address(address, resolvedNetwork);
};

export const getAddressType = (symbol: CardanoNetworkSymbol, address: string) => {
    if (isAddressValid(symbol, address)) {
        return addressType.ADDRESS;
    }

    return undefined;
};

/** The shared validator contract, with the address check narrowing to a Cardano address. */
type CardanoAddressValidator = AddressValidator<CardanoNetworkSymbol> & {
    isAddressValid: (
        networkSymbol: CardanoNetworkSymbol,
        address: string,
    ) => address is CardanoAddress;
};

export const adaValidator: CardanoAddressValidator = {
    isAddressValid,
    getAddressType,
};
