import { type Account } from '@suite-common/wallet-types';
import { BigNumber } from '@trezor/utils';

import { type ExposedAddresses, type KeyExposure } from './keyExposureTypes';

export type ExposedAddressSummary = {
    address: string;
    path: string;
    exposure: KeyExposure;
    /** Total still held on this address, in the network's smallest unit. */
    amount: string;
    utxoCount: number;
};

type ExposedAddressAccumulator = Omit<ExposedAddressSummary, 'amount'> & { amount: BigNumber };

export type GetExposedAddressSummariesParams = {
    account: Account;
    exposedAddresses: ExposedAddresses;
};

/**
 * Groups the account's exposed UTXOs by the address holding them, largest holding first.
 *
 * Addresses that are exposed but no longer hold coins are left out: nothing of the user's is at
 * stake on them.
 */
export const getExposedAddressSummaries = ({
    account,
    exposedAddresses,
}: GetExposedAddressSummariesParams): ExposedAddressSummary[] => {
    const accumulatorsByAddress = new Map<string, ExposedAddressAccumulator>();

    account.utxo?.forEach(utxo => {
        const exposure = exposedAddresses[utxo.address];

        if (exposure === undefined) {
            return;
        }

        const accumulator = accumulatorsByAddress.get(utxo.address);

        if (accumulator === undefined) {
            accumulatorsByAddress.set(utxo.address, {
                address: utxo.address,
                path: utxo.path,
                exposure,
                amount: new BigNumber(utxo.amount),
                utxoCount: 1,
            });

            return;
        }

        accumulator.amount = accumulator.amount.plus(utxo.amount);
        accumulator.utxoCount += 1;
    });

    return Array.from(accumulatorsByAddress.values())
        .sort((a, b) => b.amount.comparedTo(a.amount) ?? 0)
        .map(({ amount, ...rest }) => ({ ...rest, amount: amount.toString() }));
};
