// upstream: https://github.com/bitcoinjs/bitcoinjs-lib/blob/master/ts_src/address.ts
// differences:
// - `fromBase58Check` method is using additional "network" param and bs58check.decodeAddress instead of bs58check.decode. checking multibyte version (Zcash support).

import { bech32, bech32m } from '@scure/base';

import { decodeCashAddressOutput, encodeP2sh32CashAddress } from './bchUtils';
import * as bs58check from './bs58check';
import {
    bitcoin as BITCOIN_NETWORK,
    type Network,
    bitcoincash,
    bitcoincashTest,
    isNetworkType,
} from './networks';
import * as payments from './payments';
import * as bscript from './script';

export interface Base58CheckResult {
    hash: Buffer;
    version: number;
}

export interface Bech32Result {
    version: number;
    prefix: string;
    data: Buffer;
}

export function fromBase58Check(address: string, network = BITCOIN_NETWORK): Base58CheckResult {
    return bs58check.decodeAddress(address, network);
}

export function fromBech32(address: string): Bech32Result {
    let result: ReturnType<typeof bech32.decode> | undefined;
    let version: number;
    try {
        result = bech32.decode(address as `${string}1${string}`);
    } catch {
        // silent
    }

    if (result) {
        const { words } = result;
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const v: number = words[0];
        version = v;
        if (version !== 0) throw new TypeError(`${address} uses wrong encoding`);
    } else {
        result = bech32m.decode(address as `${string}1${string}`);
        const { words } = result;
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const v: number = words[0];
        version = v;
        if (version === 0) throw new TypeError(`${address} uses wrong encoding`);
    }

    const data = bech32.fromWords(result.words.slice(1));

    return {
        version,
        prefix: result.prefix,
        data: Buffer.from(data),
    };
}

export function toBech32(data: Buffer, version: number, prefix: string) {
    const words = bech32.toWords(data);
    words.unshift(version);

    return version === 0 ? bech32.encode(prefix, words) : bech32m.encode(prefix, words);
}

const FUTURE_SEGWIT_MAX_SIZE = 40;
const FUTURE_SEGWIT_MIN_SIZE = 2;
const FUTURE_SEGWIT_MAX_VERSION = 16;
const FUTURE_SEGWIT_MIN_VERSION = 1;
const FUTURE_SEGWIT_VERSION_DIFF = 0x50;

function toFutureSegwitAddress(output: Buffer, network = BITCOIN_NETWORK) {
    const data = output.subarray(2);

    if (data.length < FUTURE_SEGWIT_MIN_SIZE || data.length > FUTURE_SEGWIT_MAX_SIZE)
        throw new TypeError('Invalid program length for segwit address');

    // @ts-expect-error: indexing with noUncheckedIndexedAccess
    const outputByte0: number = output[0];
    const version = outputByte0 - FUTURE_SEGWIT_VERSION_DIFF;

    if (version < FUTURE_SEGWIT_MIN_VERSION || version > FUTURE_SEGWIT_MAX_VERSION)
        throw new TypeError('Invalid version for segwit address');

    if (output[1] !== data.length) throw new TypeError('Invalid script for segwit address');

    return toBech32(data, version, network.bech32);
}

// BCH only: OP_HASH256 {hash256(redeemScript)} OP_EQUAL
function toP2sh32Address(output: Buffer, network: Network) {
    const isP2sh32 =
        output.length === 35 &&
        output[0] === bscript.OPS.OP_HASH256 &&
        output[1] === 0x20 &&
        output[34] === bscript.OPS.OP_EQUAL;
    if (!isP2sh32 || !isNetworkType('bitcoinCash', network)) {
        throw new TypeError('Invalid script for P2SH32 address');
    }

    return encodeP2sh32CashAddress(
        output.subarray(2, 34),
        network.pubKeyHash === bitcoincash.pubKeyHash ? 'mainnet' : 'testnet',
    );
}

export function fromOutputScript(output: Buffer, network = BITCOIN_NETWORK) {
    try {
        return payments.p2pkh({ output, network }).address as string;
    } catch {
        // empty
    }
    try {
        return payments.p2sh({ output, network }).address as string;
    } catch {
        // empty
    }
    try {
        return payments.p2wpkh({ output, network }).address as string;
    } catch {
        // empty
    }
    try {
        return payments.p2wsh({ output, network }).address as string;
    } catch {
        // empty
    }
    try {
        return payments.p2tr({ output, network }).address as string;
    } catch {
        // empty
    }
    try {
        return toFutureSegwitAddress(output, network);
    } catch {
        // empty
    }
    try {
        return toP2sh32Address(output, network);
    } catch {
        // empty
    }

    throw new Error(`${bscript.toASM(output)} has no matching Address`);
}

// P2SH32 and token-aware BCH addresses have no legacy base58 form
function fromCashAddressOutput(address: string, network: Network): Base58CheckResult {
    if (!isNetworkType('bitcoinCash', network)) {
        throw new TypeError(`${address} is not a cash address`);
    }
    const { network: prefixNetwork, type, hash } = decodeCashAddressOutput(address);
    const { pubKeyHash, scriptHash } = prefixNetwork === 'mainnet' ? bitcoincash : bitcoincashTest;

    return { hash, version: type === 'p2pkh' ? pubKeyHash : scriptHash };
}

function decodeAddress(address: string, network: Network) {
    try {
        const { hash, version } = fromBase58Check(address, network);

        return { success: true, format: 'base58', version, hash } as const;
    } catch {
        // silent
    }
    try {
        const { hash, version } = fromCashAddressOutput(address, network);

        return { success: true, format: 'base58', version, hash } as const;
    } catch {
        try {
            const { data, prefix, version } = fromBech32(address);
            if (prefix === network.bech32) {
                return { success: true, format: 'bech32', version, hash: data } as const;
            }

            return { success: false, error: 'bech32-invalid-prefix' } as const;
        } catch {
            // silent
        }
    }

    return { success: false, error: 'unknown-format' } as const;
}

// Returned address types are compatible with trezor-address-validator types
function identifyAddressType(
    format: 'base58' | 'bech32',
    version: number,
    hash: Buffer,
    network: Network,
) {
    if (format === 'base58') {
        if (version === network.pubKeyHash) return 'p2pkh' as const;
        if (version === network.scriptHash) {
            return hash.length === 32 ? ('p2sh32' as const) : ('p2sh' as const);
        }
    } else if (format === 'bech32') {
        if (version === 0) {
            if (hash.length === 20) return 'p2wpkh' as const;
            if (hash.length === 32) return 'p2wsh' as const;
        } else if (version === 1 && hash.length === 32) {
            return 'p2tr' as const;
        } else if (
            version >= FUTURE_SEGWIT_MIN_VERSION &&
            version <= FUTURE_SEGWIT_MAX_VERSION &&
            hash.length >= FUTURE_SEGWIT_MIN_SIZE &&
            hash.length <= FUTURE_SEGWIT_MAX_SIZE
        ) {
            return 'p2w-unknown' as const;
        }
    }

    return 'unknown';
}

function createOutputScript(
    type: Exclude<ReturnType<typeof identifyAddressType>, 'unknown'>,
    hash: Buffer,
    version: number,
) {
    switch (type) {
        case 'p2pkh':
            return payments.p2pkh({ hash }).output as Buffer;
        case 'p2sh':
            return payments.p2sh({ hash }).output as Buffer;
        case 'p2sh32':
            return bscript.compile([bscript.OPS.OP_HASH256, hash, bscript.OPS.OP_EQUAL]);
        case 'p2wpkh':
            return payments.p2wpkh({ hash }).output as Buffer;
        case 'p2wsh':
            return payments.p2wsh({ hash }).output as Buffer;
        case 'p2tr':
        case 'p2w-unknown':
            return bscript.compile([version + FUTURE_SEGWIT_VERSION_DIFF, hash]);
        // no default
    }
}

export function getAddressType(address: string, network = BITCOIN_NETWORK) {
    const { success, format, version, hash } = decodeAddress(address, network);

    return success ? identifyAddressType(format, version, hash, network) : 'unknown';
}

export function toOutputScript(address: string, network = BITCOIN_NETWORK) {
    const { success, format, version, hash, error } = decodeAddress(address, network);
    if (success) {
        const type = identifyAddressType(format, version, hash, network);
        if (type !== 'unknown') {
            return createOutputScript(type, hash, version);
        }
    } else if (error === 'bech32-invalid-prefix') {
        throw new Error(`${address} has an invalid prefix`);
    }
    throw new Error(`${address} has no matching Script`);
}
