import { useMemo } from 'react';

import { getNetwork } from '@suite-common/wallet-config';
import { getFeeRate, getFeeUnits } from '@suite-common/wallet-utils';
import { Text } from '@suite-native/atoms';
import { fromWei, getEffectiveGasPrice } from '@trezor/network-ethereum-suite-common';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

type FeeFormatterProps = {
    transaction: WalletAccountTransaction;
};

export const FeeFormatter = ({ transaction }: FeeFormatterProps) => {
    const { networkType } = getNetwork(transaction.symbol);

    const formattedValue = useMemo(
        () =>
            networkType === 'ethereum'
                ? fromWei(getEffectiveGasPrice(transaction.ethereumSpecific)).toGwei()
                : transaction.feeRate || getFeeRate(transaction),
        [networkType, transaction],
    );

    const formattedUnit = getFeeUnits(networkType);

    return <Text>{`${formattedValue} ${formattedUnit}`}</Text>;
};
