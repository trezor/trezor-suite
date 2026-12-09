import { useMemo } from 'react';

import { FormattedCryptoAmount } from '@suite/amount';
import {
    asAmountSubunit,
    getNativeWrapTxKind,
    getUnwrapAmountByEthereumDataHex,
    subunitsToUnits,
} from '@suite-common/wallet-utils';
import { getWrappedNativeSymbol } from '@trezor/network-ethereum-suite-common';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { BigNumber } from '@trezor/utils';

interface WrapTxAmountProps {
    transaction: WalletAccountTransaction;
    /** Render the wrapped-token symbol (e.g. WETH) instead of the native one (e.g. ETH). */
    wrapped?: boolean;
}

export const WrapTxAmount = ({ transaction, wrapped }: WrapTxAmountProps) => {
    const { symbol } = transaction;

    const amount = useMemo(() => {
        const kind = getNativeWrapTxKind(transaction);

        if (!kind) return undefined;

        // Wrapping is 1:1, so both legs show the same amount and only differ in symbol. The amount
        // is the transaction value for a wrap and the withdraw(uint256) calldata for an unwrap.
        const subunits =
            kind === 'wrap'
                ? transaction.amount
                : getUnwrapAmountByEthereumDataHex(transaction.ethereumSpecific?.data);

        return subunits
            ? subunitsToUnits({ value: asAmountSubunit(new BigNumber(subunits)), symbol })
            : undefined;
    }, [transaction, symbol]);

    if (!amount) return null;

    return (
        <FormattedCryptoAmount
            value={amount}
            networkSymbol={wrapped ? (getWrappedNativeSymbol(symbol) ?? symbol) : symbol}
        />
    );
};
