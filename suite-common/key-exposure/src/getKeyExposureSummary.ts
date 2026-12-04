import { type Account } from '@suite-common/wallet-types';
import { BigNumber } from '@trezor/utils';

import { getAccountKeyExposureTier } from './getAccountKeyExposureTier';
import { type AccountKeyExposureTier, type ExposedAddresses } from './keyExposureTypes';

export type KeyExposureSummary = {
    tier: AccountKeyExposureTier;
    /**
     * False when no claim can be made: the account is not Bitcoin-like, its derivation path is
     * unrecognised, or its addresses or UTXOs have not been loaded yet. The amounts below are
     * meaningless unless this is true.
     */
    isAnalysisAvailable: boolean;
    /** Amount held on addresses whose public key is on chain, in the network's smallest unit. */
    exposedAmount: string;
    /** Amount still behind a key hash, in the network's smallest unit. */
    protectedAmount: string;
    exposedUtxoCount: number;
    /** Number of distinct exposed addresses that still hold at least one UTXO. */
    exposedAddressCount: number;
};

export type GetKeyExposureSummaryParams = {
    account: Account;
    exposedAddresses: ExposedAddresses;
};

/**
 * Aggregates an account's key exposure into the numbers the report and the banner show.
 */
export const getKeyExposureSummary = ({
    account,
    exposedAddresses,
}: GetKeyExposureSummaryParams): KeyExposureSummary => {
    const tier = getAccountKeyExposureTier(account);
    const isAnalysisAvailable =
        account.networkType === 'bitcoin' &&
        tier !== 'unknown' &&
        account.addresses !== undefined &&
        account.utxo !== undefined;

    let exposedAmount = new BigNumber(0);
    let protectedAmount = new BigNumber(0);
    let exposedUtxoCount = 0;
    const exposedAddressesWithFunds = new Set<string>();

    account.utxo?.forEach(utxo => {
        if (exposedAddresses[utxo.address] === undefined) {
            protectedAmount = protectedAmount.plus(utxo.amount);

            return;
        }

        exposedAmount = exposedAmount.plus(utxo.amount);
        exposedUtxoCount += 1;
        exposedAddressesWithFunds.add(utxo.address);
    });

    return {
        tier,
        isAnalysisAvailable,
        exposedAmount: exposedAmount.toString(),
        protectedAmount: protectedAmount.toString(),
        exposedUtxoCount,
        exposedAddressCount: exposedAddressesWithFunds.size,
    };
};
