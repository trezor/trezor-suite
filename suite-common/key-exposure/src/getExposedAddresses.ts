import { type Account, type WalletAccountTransaction } from '@suite-common/wallet-types';
import { type Address as AccountAddress } from '@trezor/blockchain-link-types';
import { BigNumber } from '@trezor/utils';

import { getAccountKeyExposureTier } from './getAccountKeyExposureTier';
import { type ExposedAddresses } from './keyExposureTypes';

export type GetExposedAddressesParams = {
    account: Account;
    /**
     * Pending transactions of this account. Every backend derives the per-address `sent` total
     * from confirmed history only, so a spend that is still in the mempool is invisible to it even
     * though the input has already published the key.
     */
    pendingTransactions?: WalletAccountTransaction[];
};

// A backend may omit the total rather than report a zero, so an absent value means "never spent
// from", not "spent from".
const hasBeenSpentFrom = (address: AccountAddress) =>
    address.sent !== undefined && new BigNumber(address.sent).gt(0);

const getAddressesSpentFromInMempool = (
    pendingTransactions: WalletAccountTransaction[],
): Set<string> => {
    const spentFrom = new Set<string>();

    pendingTransactions.forEach(transaction => {
        // `details` is typed as required but synthesized pending transactions omit it.
        transaction.details?.vin?.forEach(input => {
            if (input.isAddress !== true) {
                return;
            }

            input.addresses?.forEach(address => spentFrom.add(address));
        });
    });

    return spentFrom;
};

/**
 * Returns the addresses of an account whose public key is already on chain.
 *
 * Returns an empty record when the exposure cannot be determined — for a non-Bitcoin account, for
 * an unrecognised derivation path, or for one whose address list has not been loaded. Callers that
 * distinguish "nothing exposed" from "not known" must use `getKeyExposureSummary` and check
 * `isAnalysisAvailable`.
 */
export const getExposedAddresses = ({
    account,
    pendingTransactions = [],
}: GetExposedAddressesParams): ExposedAddresses => {
    const exposedAddresses: ExposedAddresses = {};

    if (account.networkType !== 'bitcoin' || account.addresses === undefined) {
        return exposedAddresses;
    }

    const tier = getAccountKeyExposureTier(account);

    if (tier === 'unknown') {
        return exposedAddresses;
    }

    if (tier === 'key-visible') {
        const { used, unused, change } = account.addresses;

        // An address that never appeared on chain has no output committing to its key yet. A
        // freshly funded address is still counted through its UTXO below, because the confirmed
        // `transfers` counter does not see the mempool.
        [...used, ...unused, ...change].forEach(address => {
            if (address.transfers > 0) {
                exposedAddresses[address.address] = 'key-visible';
            }
        });

        account.utxo?.forEach(utxo => {
            exposedAddresses[utxo.address] = 'key-visible';
        });

        return exposedAddresses;
    }

    const spentFromInMempool = getAddressesSpentFromInMempool(pendingTransactions);
    const markIfSpentFrom = (address: AccountAddress) => {
        if (hasBeenSpentFrom(address) || spentFromInMempool.has(address.address)) {
            exposedAddresses[address.address] = 'spent-from';
        }
    };

    account.addresses.used.forEach(markIfSpentFrom);
    account.addresses.unused.forEach(markIfSpentFrom);
    account.addresses.change.forEach(markIfSpentFrom);

    return exposedAddresses;
};
