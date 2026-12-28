import { type Account } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

type FindEarlierUnusedAccountIndexParams = {
    accounts: readonly Account[];
    deviceState: string | undefined;
    networkSymbol: NetworkSymbol;
    /** The account number the network is wanted on, counted from zero. */
    accountIndex: number;
};

/**
 * Outside EVM a network account can only be added once the one before it has been used, which is
 * how a recovery finds accounts again. This gives the number of the earlier account that still
 * has to be used before the asked one can be added, or nothing when adding is not held up by it.
 */
export const findEarlierUnusedAccountIndex = ({
    accounts,
    deviceState,
    networkSymbol,
    accountIndex,
}: FindEarlierUnusedAccountIndexParams): number | undefined => {
    const scopedAccounts = accounts.filter(
        account =>
            account.deviceState === deviceState &&
            account.symbol === networkSymbol &&
            account.accountType === 'normal',
    );
    const [anyAccount] = scopedAccounts;

    if (
        anyAccount === undefined ||
        anyAccount.networkType === 'ethereum' ||
        scopedAccounts.some(({ index }) => index === accountIndex)
    ) {
        return undefined;
    }

    const earlierAccounts = scopedAccounts.filter(({ index }) => index < accountIndex);
    const emptyIndexes = earlierAccounts.filter(({ empty }) => empty).map(({ index }) => index);
    const knownIndexes = new Set(earlierAccounts.map(({ index }) => index));
    const missingIndexes = Array.from({ length: accountIndex }, (_, index) => index).filter(
        index => !knownIndexes.has(index),
    );
    const [firstUnusedIndex] = [...emptyIndexes, ...missingIndexes].toSorted(
        (left, right) => left - right,
    );

    return firstUnusedIndex;
};
