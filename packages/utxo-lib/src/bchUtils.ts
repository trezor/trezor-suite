/* Utils ported from unmaintained bchaddrjs library */
import { sha256 } from '@noble/hashes/sha2.js';
import { bech32, base58check as createBase58check } from '@scure/base';
import * as cashaddr from 'cashaddrjs';

const bs58check = createBase58check(sha256);

type Format = 'legacy' | 'cashaddr';
type Network = 'mainnet' | 'testnet';
type Type = 'p2pkh' | 'p2sh';

const VERSION_BYTE: Record<Format, Record<Network, Record<Type, number>>> = {
    legacy: {
        mainnet: {
            p2pkh: 0x00,
            p2sh: 0x05,
        },
        testnet: {
            p2pkh: 0x6f,
            p2sh: 0xc4,
        },
    },
    cashaddr: {
        mainnet: {
            p2pkh: 0,
            p2sh: 1,
        },
        testnet: {
            p2pkh: 0,
            p2sh: 1,
        },
    },
};

type DecodedAddress = {
    hash: number[] | Uint8Array;
    format: Format;
    network: Network;
    type: Type;
};

const decodeBase58Address = (address: string): DecodedAddress => {
    const payload = bs58check.decode(address);
    if (payload.length !== 21) {
        throw new Error('Invalid base58 address payload length');
    }
    const version = payload[0];
    const hash = Array.prototype.slice.call(payload, 1);
    switch (version) {
        case 0x00:
            return { hash, format: 'legacy', network: 'mainnet', type: 'p2pkh' };
        case 0x05:
            return { hash, format: 'legacy', network: 'mainnet', type: 'p2sh' };
        case 0x6f:
            return { hash, format: 'legacy', network: 'testnet', type: 'p2pkh' };
        case 0xc4:
            return { hash, format: 'legacy', network: 'testnet', type: 'p2sh' };
        default:
            throw new Error('Unknown version byte: ' + version);
    }
};

const decodeCashAddressWithPrefix = (address: string): DecodedAddress => {
    const decoded = cashaddr.decode(address);
    const hash = Array.prototype.slice.call(decoded.hash, 0);
    const type: Type = decoded.type === 'P2PKH' ? 'p2pkh' : 'p2sh';
    switch (decoded.prefix) {
        case 'bitcoincash':
            return { hash, format: 'cashaddr', network: 'mainnet', type };
        case 'bchtest':
        case 'bchreg':
            return { hash, format: 'cashaddr', network: 'testnet', type };
        default:
            throw new Error('Unknown cashaddr prefix: ' + decoded.prefix);
    }
};

const decodeCashAddress = (address: string): DecodedAddress => {
    if (address.includes(':')) {
        return decodeCashAddressWithPrefix(address);
    } else {
        const prefixes = ['bitcoincash', 'bchtest', 'bchreg'];
        for (const prefix of prefixes) {
            try {
                return decodeCashAddressWithPrefix(prefix + ':' + address);
            } catch {
                /* ignore */
            }
        }
    }
    throw new Error('Invalid cashaddr address');
};

const decodeAddress = (address: string): DecodedAddress => {
    try {
        return decodeBase58Address(address);
    } catch {
        /* ignore */
    }
    try {
        return decodeCashAddress(address);
    } catch {
        /* ignore */
    }
    throw new Error('Invalid Bitcoin Cash address');
};

const CASHADDR_CHARSET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
const CASHADDR_CHECKSUM_LENGTH = 8;
const CASHADDR_GENERATOR = [
    BigInt('0x98f2bc8e61'),
    BigInt('0x79b76d99e2'),
    BigInt('0xf33e5fb3c4'),
    BigInt('0xae2eabe2a8'),
    BigInt('0x1e4f43e470'),
];

// https://github.com/bitcoincashorg/bitcoincash.org/blob/master/spec/cashaddr.md#checksum
const cashAddrPolymod = (words: number[]) =>
    words.reduce((checksum, word) => {
        const high = checksum >> BigInt(35);
        const next = ((checksum & BigInt('0x07ffffffff')) << BigInt(5)) ^ BigInt(word);

        return CASHADDR_GENERATOR.reduce(
            (acc, generator, i) => ((high >> BigInt(i)) & BigInt(1) ? acc ^ generator : acc),
            next,
        );
    }, BigInt(1)) ^ BigInt(1);

export type CashAddressOutput = {
    network: Network;
    type: Type;
    hash: Buffer;
};

/**
 * Decodes a cash address that can be paid to, including P2SH32 and the token-aware address types
 * which cashaddrjs does not know. Token-aware types (2 and 3) have the same locking script as
 * their plain counterparts (0 and 1).
 * https://github.com/cashtokens/cashtokens#cashaddress-token-support
 */
export const decodeCashAddressOutput = (address: string): CashAddressOutput => {
    if (address !== address.toLowerCase() && address !== address.toUpperCase()) {
        throw new Error('Invalid cashaddr address: mixed case');
    }
    const [prefix, payload, ...rest] = address.toLowerCase().split(':');
    const isMainnet = prefix === 'bitcoincash';
    if (!prefix || !payload || rest.length || !(isMainnet || /^bch(test|reg)$/.test(prefix))) {
        throw new Error('Invalid cashaddr prefix');
    }

    const words = Array.from(payload, char => CASHADDR_CHARSET.indexOf(char));
    const prefixWords = Array.from(prefix, char => char.charCodeAt(0) & 0x1f);
    if (words.includes(-1) || cashAddrPolymod([...prefixWords, 0, ...words]) !== BigInt(0)) {
        throw new Error('Invalid cashaddr checksum');
    }

    // cashaddr regroups bits the same way as bech32, non-zero padding throws
    const data = Buffer.from(bech32.fromWords(words.slice(0, -CASHADDR_CHECKSUM_LENGTH)));
    const version = data[0];
    const hash = data.subarray(1);
    const network = isMainnet ? 'mainnet' : 'testnet';

    // version byte: 1 reserved bit, 4 bits of type, 3 bits of hash size
    if ((version === 0x00 || version === 0x10) && hash.length === 20) {
        return { network, type: 'p2pkh', hash };
    }
    if ((version === 0x08 || version === 0x18) && hash.length === 20) {
        return { network, type: 'p2sh', hash };
    }
    if ((version === 0x0b || version === 0x1b) && hash.length === 32) {
        return { network, type: 'p2sh', hash };
    }
    throw new Error('Unsupported cashaddr type');
};

export const encodeP2sh32CashAddress = (hash: Buffer, network: Network): string =>
    cashaddr.encode(
        network === 'mainnet' ? 'bitcoincash' : 'bchtest',
        'P2SH',
        new Uint8Array(hash),
    );

export const isCashAddress = (address: string): boolean =>
    decodeAddress(address).format === 'cashaddr';

export const toLegacyAddress = (address: string): string => {
    const decoded = decodeAddress(address);
    if (decoded.format === 'legacy') {
        return address;
    }
    const version = VERSION_BYTE['legacy'][decoded.network][decoded.type];
    const buffer = Buffer.alloc(1 + decoded.hash.length);
    buffer[0] = version;
    buffer.set(decoded.hash, 1);

    return bs58check.encode(buffer);
};

export const toCashAddress = (address: string): string => {
    const decoded = decodeAddress(address);
    const prefix = decoded.network === 'mainnet' ? 'bitcoincash' : 'bchtest';
    const type = decoded.type === 'p2pkh' ? 'P2PKH' : 'P2SH';
    const hash = new Uint8Array(decoded.hash);

    return cashaddr.encode(prefix, type, hash);
};
