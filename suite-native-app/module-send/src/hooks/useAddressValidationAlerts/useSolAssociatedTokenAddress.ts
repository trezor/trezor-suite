import { useState } from 'react';

import { getNetworkType } from '@suite-common/wallet-config';
import { isProgramDerivedAccount } from '@suite-common/wallet-utils';
import { useFormContext } from '@suite-native/forms';
import { useTranslate } from '@suite-native/intl';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { asCoinSymbol } from '@trezor/connect-common';
import { type NetworkSymbol } from '@trezor/network-module-types';

export const useSolAssociatedTokenAddress = () => {
    const [isSolATA, setIsSolATA] = useState(false);
    const { translate } = useTranslate();
    const { setError } = useFormContext();

    const checkSolAssociatedTokenAddress = async ({
        value,
        symbol,
        fieldName,
    }: {
        value: string;
        symbol: NetworkSymbol;
        fieldName: string;
    }) => {
        const networkType = getNetworkType(symbol);
        if (networkType !== 'solana') return;
        const response = await TrezorBlockchain.getAccountInfo({
            descriptor: value,
            coin: asCoinSymbol(symbol),
            details: 'basic',
        });

        if (!response.success) {
            setError(fieldName, {
                message: translate(
                    'moduleSend.outputs.recipients.solAssociatedAccountAddress.alert.title',
                ),
            });

            setIsSolATA(false);

            return;
        }

        setIsSolATA(isProgramDerivedAccount(response.payload));
    };

    return { isSolATA, checkSolAssociatedTokenAddress };
};
