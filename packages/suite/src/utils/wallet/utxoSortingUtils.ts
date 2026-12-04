import { type ExposedAddresses } from '@suite-common/key-exposure';
import { type UtxoSorting, type WalletAccountTransaction } from '@suite-common/wallet-types';
import type { AccountUtxo } from '@trezor/connect';
import { BigNumber } from '@trezor/utils';

type UtxoSortingFunction = (a: AccountUtxo, b: AccountUtxo) => number;

type UtxoSortingContext = {
    accountTransactions: WalletAccountTransaction[];
    exposedAddresses: ExposedAddresses;
};

type UtxoSortingFunctionWithContext = (context: UtxoSortingContext) => UtxoSortingFunction;

const performSecondarySorting: UtxoSortingFunction = (a, b) => {
    const secondaryComparison = b.txid.localeCompare(a.txid);
    if (secondaryComparison === 0) {
        return b.vout - a.vout;
    }

    return secondaryComparison;
};

const wrapSecondarySorting =
    (sortFunction: UtxoSortingFunctionWithContext): UtxoSortingFunctionWithContext =>
    context =>
    (a, b) => {
        const result = sortFunction(context)(a, b);

        if (result !== 0) {
            return result;
        }

        return performSecondarySorting(a, b);
    };

const sortFromLargestToSmallest: UtxoSortingFunctionWithContext = () => (a, b) =>
    new BigNumber(b.amount).comparedTo(new BigNumber(a.amount)) ?? 0;

const sortFromNewestToOldest: UtxoSortingFunctionWithContext =
    ({ accountTransactions }) =>
    (a, b) => {
        if (a.blockHeight > 0 && b.blockHeight > 0) {
            return b.blockHeight - a.blockHeight;
        } else {
            // Pending transactions do not have blockHeight, so we must use blockTime of the transaction instead.
            const getBlockTime = (txid: string) => {
                const transaction = accountTransactions.find(
                    transaction => transaction.txid === txid,
                );

                return transaction?.blockTime ?? 0;
            };

            return getBlockTime(b.txid) - getBlockTime(a.txid);
        }
    };

// Exposure belongs to the address, so a plain lookup is enough -- no need to derive an outpoint.
const sortFromExposedToProtected: UtxoSortingFunctionWithContext =
    ({ exposedAddresses }) =>
    (a, b) => {
        const getExposureRank = (utxo: AccountUtxo) =>
            exposedAddresses[utxo.address] === undefined ? 1 : 0;

        return getExposureRank(a) - getExposureRank(b);
    };

const utxoSortMap: Record<UtxoSorting, UtxoSortingFunctionWithContext> = {
    largestFirst: wrapSecondarySorting(sortFromLargestToSmallest),
    smallestFirst:
        context =>
        (...params) =>
            wrapSecondarySorting(sortFromLargestToSmallest)(context)(...params) * -1,

    exposedFirst: wrapSecondarySorting(sortFromExposedToProtected),

    newestFirst: wrapSecondarySorting(sortFromNewestToOldest),
    oldestFirst:
        context =>
        (...params) =>
            wrapSecondarySorting(sortFromNewestToOldest)(context)(...params) * -1,
};

type SortUtxosParams = {
    utxos: AccountUtxo[];
    utxoSorting: UtxoSorting | undefined;
    accountTransactions: WalletAccountTransaction[];
    exposedAddresses: ExposedAddresses;
};

export const sortUtxos = ({
    utxos,
    utxoSorting,
    accountTransactions,
    exposedAddresses,
}: SortUtxosParams): AccountUtxo[] => {
    // A draft persisted by a newer build can name a sorting this one does not have, so the lookup
    // is treated as optional even though the Record type says otherwise.
    const sortingFunction = utxoSorting === undefined ? undefined : utxoSortMap[utxoSorting];

    if (sortingFunction === undefined) {
        return utxos;
    }

    return utxos.toSorted(sortingFunction({ accountTransactions, exposedAddresses }));
};
