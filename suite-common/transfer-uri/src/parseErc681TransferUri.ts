import { getNetwork, getNetworkByEvmChainId } from '@suite-common/wallet-config';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber, safeParseUrl } from '@trezor/utils';

import { parseBip321Uri } from './parseBip321Uri';

/**
 * Parsed information from an ERC-681 URI.
 * @see https://eips.ethereum.org/EIPS/eip-681
 */
export type Erc681TransferInfo = {
    contractAddress?: string; // ERC-20 token contract address (absent for plain ETH transfers)
    recipientAddress: string; // The transfer recipient address
    amount?: string; // Plain transfer amount in whole coins, converted from `value` in wei (optional)
    label?: string; // Plain transfer label (optional)
    tokenAmount?: string; // Raw uint256 amount in the token's smallest unit (optional)
    networkSymbol?: NetworkSymbol; // Network symbol resolved from the @chainId suffix (e.g. 8453 → 'base')
};

const EVM_ADDRESS_REGEXP = /^0x[0-9a-fA-F]{40}$/;
const DIGITS_REGEXP = /^\d+$/;
const VALUE_REGEXP = /^\d+(\.\d+)?(e\d{1,2})?$/i; // ERC-681 also allows e.g. 2.014e18
const LEADING_TRAILING_SLASH_REGEXP = /^\/|\/$/g;

// Ensures the URI uses the "ethereum://" form so the URL API treats it as
// hierarchical and splits "address@chainId" into username + host.
const ensureDoubleSlashScheme = (uri: string): string => {
    if (uri.startsWith('ethereum://')) return uri;

    return uri.replace('ethereum:', 'ethereum://');
};

const weiToCoinAmount = (value: string, networkSymbol: NetworkSymbol): string | undefined => {
    const wei = new BigNumber(VALUE_REGEXP.test(value) ? value : NaN);
    if (!wei.isInteger() || wei.isZero()) return undefined;

    return wei.shiftedBy(-getNetwork(networkSymbol).decimals).toString();
};

/**
 * Parses an ERC-681 URI.
 *
 * Supported formats:
 * - `ethereum:[//]{address}[@{chainId}][?value={wei}]` — plain ETH receive
 * - `ethereum:[//]{contractAddress}[@{chainId}]/transfer?address={recipient}[&uint256={amount}]` — ERC-20 transfer
 *
 * @returns Parsed info, or `null` if the URI is not a recognized ERC-681 URI.
 */
export const parseErc681TransferUri = (uri: string): Erc681TransferInfo | null => {
    const url = safeParseUrl(ensureDoubleSlashScheme(uri));
    if (!url) return null;

    // After normalization, the URL API gives us:
    //   "ethereum://addr"          → username='',   host=addr
    //   "ethereum://addr@chainId"  → username=addr, host=chainId
    let address: string;
    let networkSymbol: NetworkSymbol | undefined;
    if (url.username) {
        address = url.username;

        const chainId = url.host;
        if (!DIGITS_REGEXP.test(chainId)) return null;
        networkSymbol = getNetworkByEvmChainId(Number(chainId))?.symbol;
        if (!networkSymbol) return null;
    } else {
        address = url.host;
    }

    if (!EVM_ADDRESS_REGEXP.test(address)) return null;

    const functionName = url.pathname.replace(LEADING_TRAILING_SLASH_REGEXP, '');

    // No function call — plain ETH receive, which can also carry the BIP-321 `amount` and `label`.
    if (functionName === '') {
        const bip321 = parseBip321Uri(url);
        if (!bip321.success) return null;

        const wei = url.searchParams.get('value');
        const coinAmount =
            wei === null
                ? undefined
                : weiToCoinAmount(wei, networkSymbol ?? asNetworkSymbol('eth'));
        // Without the amount, the address would combine with what the form already holds.
        if (wei !== null && !coinAmount) return null;

        return {
            recipientAddress: address,
            amount: bip321.payload.amount ?? coinAmount,
            label: bip321.payload.label,
            networkSymbol,
        };
    }

    if (functionName !== 'transfer') return null;

    const recipientAddress = url.searchParams.get('address');
    const rawTokenAmount = url.searchParams.get('uint256');

    if (!recipientAddress || !EVM_ADDRESS_REGEXP.test(recipientAddress)) return null;
    if (rawTokenAmount !== null && !DIGITS_REGEXP.test(rawTokenAmount)) return null;

    return {
        contractAddress: address,
        recipientAddress,
        tokenAmount: rawTokenAmount ?? undefined,
        networkSymbol,
    };
};
