import { type Account } from '@suite-common/wallet-types';
import { BigNumber } from '@trezor/utils';

import { type TradingComposedTransactionInfo } from '../reducers/tradingCommonReducer';

export const getTradingReusableFeePerUnit = (
    networkType: Account['networkType'],
    { fee, bytes, feePerByte }: NonNullable<TradingComposedTransactionInfo['composed']>,
) => {
    if (networkType !== 'bitcoin' || !fee || !bytes) {
        return feePerByte;
    }

    return new BigNumber(fee).div(bytes).decimalPlaces(2, BigNumber.ROUND_DOWN).toString();
};
