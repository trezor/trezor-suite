import { type Explorer, type NetworkType } from './networkTypes';

// `{} extends Pick<T, K>` is the canonical TS idiom for distinguishing required vs
// optional properties — it relies on {}'s "any non-nullish" semantics and cannot be
// expressed with Record<string, never>, which is strictly empty.
type RequiredKeys<T> = {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    [K in keyof T]-?: {} extends Pick<T, K> ? never : K;
}[keyof T];

type OptionalKeys<T> = {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    [K in keyof T]-?: {} extends Pick<T, K> ? K : never;
}[keyof T];

function getExplorerUrlSuffix<T, K extends RequiredKeys<T>>(obj: T, key: K): string;
function getExplorerUrlSuffix<T, K extends OptionalKeys<T>>(obj: T, key: K): string | undefined;

function getExplorerUrlSuffix<T, K extends keyof T>(obj: T, key: K): string | undefined {
    const value = obj[key];

    if (typeof value === 'string') {
        const slug = value.split('/');

        return slug[slug.length - 2];
    }

    return undefined;
}

export const getParsedExplorerUrls = (explorer: Explorer): Explorer => {
    const { base, queryString } = explorer;

    const tx = getExplorerUrlSuffix(explorer, 'tx');
    const address = getExplorerUrlSuffix(explorer, 'address');
    const nft = getExplorerUrlSuffix(explorer, 'nft');
    const token = getExplorerUrlSuffix(explorer, 'token');
    const contract = getExplorerUrlSuffix(explorer, 'contract');
    const block = getExplorerUrlSuffix(explorer, 'block');

    return { base, tx, address, nft, token, contract, block, queryString };
};

export const getExplorerUrl = (explorer: Explorer | undefined, key: keyof Explorer) => {
    if (!explorer) {
        return undefined;
    }

    return `${explorer.base}/${explorer[key]}/`;
};

/**
 * The explorer page of one transaction, with the query string the explorer needs (Solana). The id is
 * encoded: it can come from a trade provider, and must not be able to alter the path or the query.
 */
export const getTxExplorerUrl = (explorer: Explorer | undefined, txid: string) => {
    const txUrl = getExplorerUrl(explorer, 'tx');

    return txUrl ? `${txUrl}${encodeURIComponent(txid)}${explorer?.queryString ?? ''}` : undefined;
};

// Explorers of these networks find a block by its hash only (cexplorer.io).
const BLOCK_HASH_ONLY_NETWORK_TYPES: readonly NetworkType[] = ['cardano'];

// Every explorer of these networks takes the hash, and some of them the height as well, so the
// hash is used whenever the backend sent one.
const BLOCK_HASH_PREFERRED_NETWORK_TYPES: readonly NetworkType[] = ['bitcoin'];

type GetBlockIdParams = {
    networkType: NetworkType;
    blockHeight: number;
    blockHash?: string;
};

const getBlockId = ({ networkType, blockHeight, blockHash }: GetBlockIdParams) => {
    if (BLOCK_HASH_ONLY_NETWORK_TYPES.includes(networkType)) {
        return blockHash || undefined;
    }

    if (BLOCK_HASH_PREFERRED_NETWORK_TYPES.includes(networkType)) {
        return blockHash || `${blockHeight}`;
    }

    // Solana's blockHash is the recent blockhash the transaction was signed with, not its block.
    return `${blockHeight}`;
};

export type GetBlockUrlParams = {
    explorer: Explorer | undefined;
    networkType: NetworkType;
    blockHeight?: number;
    blockHash?: string;
};

// Counted by hand rather than with a regular expression: an explorer URL can be user input (a
// custom explorer), and a pattern of repeated slashes backtracks polynomially on a long run of them.
const trimSlashes = (value: string, side: 'end' | 'both') => {
    let start = 0;
    let end = value.length;

    while (side === 'both' && start < end && value[start] === '/') {
        start += 1;
    }

    while (end > start && value[end - 1] === '/') {
        end -= 1;
    }

    return value.slice(start, end);
};

/**
 * The explorer page of the block (ledger, slot) a transaction is in. Undefined when the explorer
 * has no block page, the transaction is not in a block yet, or the explorer needs a block hash and
 * the backend sent none.
 */
export const getBlockUrl = ({
    explorer,
    networkType,
    blockHeight,
    blockHash,
}: GetBlockUrlParams) => {
    if (!explorer?.block || blockHeight === undefined || blockHeight <= 0) {
        return undefined;
    }

    const blockId = getBlockId({ networkType, blockHeight, blockHash });

    if (blockId === undefined) {
        return undefined;
    }

    const base = trimSlashes(explorer.base, 'end');
    const block = trimSlashes(explorer.block, 'both');

    return `${base}/${block}/${encodeURIComponent(blockId)}${explorer.queryString ?? ''}`;
};
