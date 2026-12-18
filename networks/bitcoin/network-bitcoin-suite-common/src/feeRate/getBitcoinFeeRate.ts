import { BigNumber } from '@trezor/utils';
import { Transaction } from '@trezor/utxo-lib';

export type BitcoinFeeRateTransaction = {
    fee: string;
    vsize?: number;
    hex?: string;
    details: { size: number };
};

// Fees are priced per virtual byte; witness data makes `details.size` larger than the vsize.
const getVirtualSize = (tx: BitcoinFeeRateTransaction) => {
    if (tx.vsize) return tx.vsize;
    if (!tx.hex) return tx.details.size;

    try {
        return Transaction.fromHex(tx.hex).virtualSize();
    } catch {
        // e.g. a Zcash serialization, which has no witness data, so its size is the vsize
        return tx.details.size;
    }
};

export const getBitcoinFeeRate = (tx: BitcoinFeeRateTransaction) =>
    new BigNumber(tx.fee).div(getVirtualSize(tx)).integerValue(BigNumber.ROUND_CEIL).toString();
