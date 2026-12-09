import {
    getWrappedNativeAddress as getEthereumWrappedNativeAddress,
    getWrappedNativeSymbol as getEthereumWrappedNativeSymbol,
    getWrappedNativeToken as getEthereumWrappedNativeToken,
    isNativeTokenWrappable as isEthereumNativeTokenWrappable,
    isWrappedNativeToken as isEthereumWrappedNativeToken,
} from '@trezor/network-ethereum/constants';
import { isSupportedEthereumNetwork } from '@trezor/network-ethereum-types';
import type { NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import { Calldata } from './calldata/calldata';

/**
 * TODO: Migrate callers to keep wrapped-native-token logic inside the Ethereum module.
 * @deprecated This helper must NEVER be called from outside the Ethereum module.
 * Inside the module, use getEthereumWrappedNativeToken from
 * `@trezor/network-ethereum/constants` directly.
 */
export const getWrappedNativeToken = (networkSymbol: NetworkSymbol) => {
    if (!isSupportedEthereumNetwork(networkSymbol)) {
        return undefined;
    }

    return getEthereumWrappedNativeToken(networkSymbol);
};

/**
 * TODO: Migrate callers to keep wrapped-native-token logic inside the Ethereum module.
 * @deprecated This helper must NEVER be called from outside the Ethereum module.
 * Inside the module, use getEthereumWrappedNativeAddress from
 * `@trezor/network-ethereum/constants` directly.
 */
export const getWrappedNativeAddress = (networkSymbol: NetworkSymbol) => {
    if (!isSupportedEthereumNetwork(networkSymbol)) {
        return undefined;
    }

    return getEthereumWrappedNativeAddress(networkSymbol);
};

/**
 * TODO: Migrate callers to keep wrapped-native-token logic inside the Ethereum module.
 * @deprecated This helper must NEVER be called from outside the Ethereum module.
 * Inside the module, use getEthereumWrappedNativeSymbol from
 * `@trezor/network-ethereum/constants` directly.
 */
export const getWrappedNativeSymbol = (networkSymbol: NetworkSymbol) => {
    if (!isSupportedEthereumNetwork(networkSymbol)) {
        return undefined;
    }

    return getEthereumWrappedNativeSymbol(networkSymbol);
};

/**
 * TODO: Migrate callers to keep wrapped-native-token logic inside the Ethereum module.
 * @deprecated This helper must NEVER be called from outside the Ethereum module.
 * Inside the module, use isNativeTokenWrappable from
 * `@trezor/network-ethereum/constants` directly.
 */
export const isNativeTokenWrappable = (networkSymbol: NetworkSymbol): boolean => {
    if (!isSupportedEthereumNetwork(networkSymbol)) {
        return false;
    }

    return isEthereumNativeTokenWrappable(networkSymbol);
};

/**
 * TODO: Migrate callers to keep wrapped-native-token logic inside the Ethereum module.
 * @deprecated This helper must NEVER be called from outside the Ethereum module.
 * Inside the module, use isEthereumWrappedNativeToken from
 * `@trezor/network-ethereum/constants` directly.
 */
export const isWrappedNativeToken = (
    networkSymbol: NetworkSymbol,
    contractAddress?: string | null,
): boolean => {
    if (!isSupportedEthereumNetwork(networkSymbol)) {
        return false;
    }

    return isEthereumWrappedNativeToken(networkSymbol, contractAddress);
};

type GetWrappedNativeOperationParams = {
    networkSymbol: NetworkSymbol;
    kind: 'wrap' | 'unwrap';
    amount: string;
};

export const getWrappedNativeOperation = ({
    networkSymbol,
    kind,
    amount,
}: GetWrappedNativeOperationParams) => {
    const token = getWrappedNativeToken(networkSymbol);
    if (!token) return undefined;

    const subunits = new BigNumber(amount).shiftedBy(token.decimals);
    if (!subunits.isInteger() || !subunits.gt(0)) return undefined;

    const encoded =
        kind === 'wrap'
            ? Calldata.evm.weth.deposit.encode({})
            : Calldata.evm.weth.withdraw.encode({ wad: subunits });
    if (!encoded.isValid || !encoded.data) return undefined;

    return {
        to: token.address,
        data: encoded.data,
        value: kind === 'wrap' ? subunits.toFixed(0) : '0',
    };
};
