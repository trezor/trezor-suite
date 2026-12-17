import {
    type Explorer,
    type NetworkSymbolExtended,
    type NetworkType,
    getExplorerUrl,
    getNetworkDisplaySymbol,
    getNetworkType,
} from '@suite-common/wallet-config';
import {
    type EthereumSpecific,
    type TokenInfo,
    type TokenStandard,
    type TokenTransfer,
} from '@trezor/blockchain-link-types';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import { asAmountSubunit } from './AmountTypes';
import { subunitsToUnits } from './amountUtils';

export const getContractAddressForNetworkSymbol = (
    symbol: NetworkSymbolExtended,
    contractAddress: string,
) => {
    const networkType = getNetworkType(symbol.toLowerCase() as NetworkSymbol);

    switch (networkType) {
        case 'ethereum':
            return contractAddress.toLowerCase();
        default:
            return contractAddress;
    }
};

const getTokenExplorerSuffix = (
    networkType: NetworkType,
    token: Pick<TokenInfo, 'standard'>,
): keyof Explorer => {
    // A `C…` contract id lives under the explorer's contract path.
    if (networkType === 'stellar') {
        return token.standard === 'STELLAR-CONTRACT' ? 'contract' : 'token';
    }

    return networkType === 'cardano' ? 'token' : 'address';
};

export const getTokenExplorerUrl = (
    explorer: Explorer,
    networkType: NetworkType,
    token: Pick<TokenInfo, 'contract' | 'fingerprint' | 'standard'>,
) => {
    const explorerUrl = getExplorerUrl(explorer, getTokenExplorerSuffix(networkType, token));
    const contractAddress = networkType === 'cardano' ? token.fingerprint : token.contract;
    const queryString = explorer.queryString ?? '';

    return `${explorerUrl}${contractAddress}${queryString}`;
};

export const getNftExplorerUrl = (explorer: Explorer, nft: TokenInfo, id: string) => {
    const explorerUrl = getExplorerUrl(explorer, 'nft');
    const contractAddressWithId = nft.contract + `/${id}`;
    const queryString = explorer.queryString ?? ''; // queryString is used for solana only.

    return `${explorerUrl}${contractAddressWithId}${queryString}`;
};

export const getNftContractExplorerUrl = (explorer: Explorer, nft: TokenInfo) => {
    const explorerUrl = getExplorerUrl(explorer, 'address');
    const contractAddress = nft.contract;
    const queryString = explorer.queryString ?? '';

    return `${explorerUrl}${contractAddress}${queryString}`;
};

export const isTokenMatchesSearch = (token: TokenInfo, rawSearch: string) => {
    const search = rawSearch.toLowerCase();

    return (
        token.symbol?.toLowerCase().includes(search) ||
        token.name?.toLowerCase().includes(search) ||
        token.contract.toLowerCase().includes(search) ||
        token.fingerprint?.toLowerCase().includes(search) ||
        token.policyId?.toLowerCase().includes(search)
    );
};

const isTokenNameMatchesSearch = (name: string | undefined, search: string) =>
    name
        ?.toLowerCase()
        .split(/\s+/)
        .some(word => word.startsWith(search)) ?? false;

export const isTokenTransferMatchesSearch = (token: TokenTransfer, search: string) =>
    token.symbol?.toLowerCase().includes(search) ||
    isTokenNameMatchesSearch(token.name, search) ||
    token.contract.toLowerCase().includes(search);

export const isNativeDisplaySymbolSearch = (symbol: NetworkSymbol, search: string) =>
    getNetworkDisplaySymbol(symbol).toLowerCase() === search;

export const isNativeTransferMatchesSearch = (
    transaction: WalletAccountTransaction,
    search: string,
) => {
    if (!isNativeDisplaySymbolSearch(transaction.symbol, search)) {
        return false;
    }

    const hasNativeInternalTransfer = transaction.internalTransfers.some(
        transfer => transfer.type === 'sent' || transfer.type === 'recv',
    );
    const hasNativeAmount =
        ['sent', 'recv', 'joint', 'contract'].includes(transaction.type) &&
        transaction.amount !== '0';

    return hasNativeInternalTransfer || hasNativeAmount;
};

export const isNftMatchesSearch = (token: TokenInfo, search: string) =>
    token.symbol?.toLowerCase().includes(search) ||
    token.name?.toLowerCase().includes(search) ||
    token.contract?.toLowerCase().includes(search);

export const isFunctionSelectorMatchesSearch = (evmSpecific: EthereumSpecific, search: string) => {
    if (evmSpecific?.parsedData?.name.toLowerCase().includes(search.toLowerCase())) return true;

    return false;
};

const PRESERVE_TOKEN_SYMBOL_CASE_STANDARDS: ReadonlySet<TokenStandard> = new Set([
    'ERC20',
    'ERC721',
    'ERC1155',
    'BEP20',
    'BEP721',
    'BEP1155',
    'TRC10',
    'TRC20',
    // Stellar asset codes are case-sensitive, e.g. `yUSDC` and `YUSDC` are different assets.
    'STELLAR-CLASSIC',
    'STELLAR-CONTRACT',
]);

export const shouldUppercaseTokenSymbol = (token: Partial<Pick<TokenInfo, 'standard'>>) =>
    token.standard ? !PRESERVE_TOKEN_SYMBOL_CASE_STANDARDS.has(token.standard) : true;

type GetReceivedTokenAmountParams = {
    networkSymbol: NetworkSymbol;
    recipient: string;
    transaction: Pick<WalletAccountTransaction, 'tokens'>;
    token: { contract: string; decimals: number };
};

/**
 * The amount of a token the transaction credited to the account, in token units: its incoming
 * transfers of the contract summed, e.g. the shares a vault minted for a deposit. Returns `null`
 * when the transaction lists no incoming transfer of the token, e.g. when the backend reports no
 * token transfers at all.
 */
export const getReceivedTokenAmount = ({
    networkSymbol,
    recipient,
    transaction,
    token,
}: GetReceivedTokenAmountParams): string | null => {
    const contract = getContractAddressForNetworkSymbol(networkSymbol, token.contract);

    const recipientAddress = getContractAddressForNetworkSymbol(networkSymbol, recipient);
    const receivedTransfers = transaction.tokens.filter(
        transfer =>
            transfer.type === 'recv' &&
            getContractAddressForNetworkSymbol(networkSymbol, transfer.to) === recipientAddress &&
            getContractAddressForNetworkSymbol(networkSymbol, transfer.contract) === contract,
    );

    if (receivedTransfers.length === 0) {
        return null;
    }

    const receivedSubunits = receivedTransfers.reduce(
        (sum, transfer) => sum.plus(transfer.amount),
        new BigNumber(0),
    );

    if (!receivedSubunits.isFinite()) {
        return null;
    }

    return subunitsToUnits({
        value: asAmountSubunit(receivedSubunits),
        decimals: token.decimals,
    }).toFixed();
};

export const isErc4626 = (token?: TokenInfo | null) =>
    !!token && (token.protocols?.includes('erc4626') ?? false);

export const getErc4626Contracts = (tokens: TokenInfo[] | undefined) =>
    new Set(tokens?.filter(isErc4626).map(token => token.contract.toLowerCase()));

export const sortTokensByName = (a: Pick<TokenInfo, 'name'>, b: Pick<TokenInfo, 'name'>) =>
    (a.name ?? '').localeCompare(b.name ?? '');
