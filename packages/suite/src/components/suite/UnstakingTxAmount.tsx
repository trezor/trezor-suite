import { useMemo } from 'react';

import { FormattedCryptoAmount } from '@suite/amount';
import { asAmountSubunit, subunitsToUnits } from '@suite-common/wallet-utils';
import {
    getUnstakeAmountByEthereumDataHex,
    isUnstakeTx,
} from '@trezor/network-ethereum-suite-common';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { BigNumber } from '@trezor/utils';

interface UnstakingTxAmountProps {
    transaction: WalletAccountTransaction;
}

export const UnstakingTxAmount = ({ transaction }: UnstakingTxAmountProps) => {
    const { ethereumSpecific, solanaSpecific, tronSpecific, symbol } = transaction;

    const unstakeAmount = useMemo(() => {
        if (tronSpecific?.unstakeAmount) return tronSpecific.unstakeAmount;

        if (solanaSpecific?.stakeOperation?.type === 'unstake') {
            return solanaSpecific.stakeOperation.amount ?? '0';
        }

        if (isUnstakeTx(ethereumSpecific?.parsedData?.methodId)) {
            return getUnstakeAmountByEthereumDataHex(ethereumSpecific?.data);
        }

        return undefined;
    }, [ethereumSpecific, solanaSpecific, tronSpecific]);

    if (!unstakeAmount) return null;

    return (
        <>
            {' '}
            <FormattedCryptoAmount
                value={subunitsToUnits({
                    value: asAmountSubunit(new BigNumber(unstakeAmount)),
                    symbol,
                })}
                networkSymbol={symbol}
            />
        </>
    );
};
