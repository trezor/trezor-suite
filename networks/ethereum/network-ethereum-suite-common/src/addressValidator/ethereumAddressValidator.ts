import { keccak_256 } from '@noble/hashes/sha3.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';

import type { EthereumLikeAddress, EthereumNetworkSymbol } from '@trezor/network-ethereum-types';
import {
    type AddressCorrection,
    type AddressValidator,
    addressType,
} from '@trezor/network-module-suite-common-types';

function verifyChecksum(address: string): boolean {
    const stripped = address.replace('0x', '');
    const addressHash = bytesToHex(keccak_256(utf8ToBytes(stripped.toLowerCase())));

    for (let i = 0; i < 40; i++) {
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const hashChar: string = addressHash[i];
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const strippedChar: string = stripped[i];
        if (
            (parseInt(hashChar, 16) > 7 && strippedChar.toUpperCase() !== strippedChar) ||
            (parseInt(hashChar, 16) <= 7 && strippedChar.toLowerCase() !== strippedChar)
        ) {
            return false;
        }
    }

    return true;
}

export const isAddressValid = (
    _symbol: EthereumNetworkSymbol,
    address: string,
): address is EthereumLikeAddress => {
    if (!/^0x[0-9a-fA-F]{40}$/.test(address)) {
        // Check if it has the basic requirements of an address
        return false;
    }

    if (/^0x[0-9a-f]{40}$/.test(address) || /^0x?[0-9A-F]{40}$/.test(address)) {
        // If it's all small caps or all all caps, return true
        return true;
    }

    return verifyChecksum(address);
};

export const getAddressType = (_symbol: EthereumNetworkSymbol, address: string) => {
    if (isAddressValid(_symbol, address)) {
        return addressType.ADDRESS;
    }

    return undefined;
};

// Hex addresses are accepted only with a lowercase `0x` prefix, so `0X` is lowercased.
export const autocorrectAddress = (
    symbol: EthereumNetworkSymbol,
    address: string,
): AddressCorrection => {
    const corrected = `0x${address.slice(2)}`;

    if (address.startsWith('0X') && isAddressValid(symbol, corrected)) {
        return { address: corrected, type: 'hexPrefix' };
    }

    return { address, type: 'unchanged' };
};

/** The shared validator contract, with the address check narrowing to an Ethereum-like address. */
type EthereumAddressValidator = AddressValidator<EthereumNetworkSymbol> & {
    isAddressValid: (
        networkSymbol: EthereumNetworkSymbol,
        address: string,
    ) => address is EthereumLikeAddress;
};

export const ethereumValidator: EthereumAddressValidator = {
    isAddressValid,
    getAddressType,
    autocorrectAddress,
};
