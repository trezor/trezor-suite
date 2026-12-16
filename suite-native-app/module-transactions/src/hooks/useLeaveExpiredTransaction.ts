import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { useIsFocused, useNavigation } from '@react-navigation/native';

import {
    type BlockchainRootState,
    selectBlockchainHeightBySymbol,
} from '@suite-common/wallet-core';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

type ExpirableTransaction = Pick<WalletAccountTransaction, 'symbol' | 'deadline'>;

type UseLeaveExpiredTransactionParams = {
    transaction: ExpirableTransaction | null | undefined;
};

export const useLeaveExpiredTransaction = ({ transaction }: UseLeaveExpiredTransactionParams) => {
    const navigation = useNavigation();
    const isFocused = useIsFocused();

    const [lastTransaction, setLastTransaction] = useState(transaction);

    if (transaction && transaction !== lastTransaction) {
        setLastTransaction(transaction);
    }

    const blockHeight = useSelector((state: BlockchainRootState) =>
        lastTransaction ? selectBlockchainHeightBySymbol(state, lastTransaction.symbol) : undefined,
    );

    // Only the app's own pending entry carries a deadline, and the refresh drops it once that
    // passed with nothing landed. Any other absence is no expiry: an entry the backend reported may
    // be missing for a moment while it confirms, and a cancelled one is replaced before its deadline.
    const hasExpired =
        !transaction &&
        lastTransaction?.deadline !== undefined &&
        blockHeight !== undefined &&
        lastTransaction.deadline < blockHeight;

    useEffect(() => {
        if (hasExpired && isFocused && navigation.canGoBack()) {
            navigation.goBack();
        }
    }, [hasExpired, isFocused, navigation]);

    return hasExpired;
};
