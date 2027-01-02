import { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';

import {
    type StakingRootState,
    selectStakingAccountTotals,
    useNetworkStakingPeriods,
} from '@suite-common/earn-staking';
import {
    type AccountsRootState,
    type TransactionsRootState,
    selectAccountByKey,
    selectAccountTransactions,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { formatNetworkAmount, isPositiveBalance } from '@suite-common/wallet-utils';
import {
    getChangedInternalTx,
    getInstantStakeType,
    isSupportedEthStakingNetworkSymbol,
} from '@trezor/network-ethereum-suite-common';
import { type NetworkSymbol } from '@trezor/network-module-types';

type InstantUnstakeBannerData = {
    amount: string;
    symbol: NetworkSymbol;
    unstakingPeriodInDays: number | null;
    dismiss: () => void;
};

export const useInstantUnstakeBanner = (
    accountKey: AccountKey,
): InstantUnstakeBannerData | null => {
    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );
    const txs = useSelector((state: TransactionsRootState) =>
        selectAccountTransactions(state, accountKey),
    );
    const descriptor = account?.descriptor;
    const symbol = account?.symbol;

    const { exitPeriodDays } = useNetworkStakingPeriods(symbol ?? null);
    const { unstaking } = useSelector((state: StakingRootState) =>
        selectStakingAccountTotals(state, accountKey),
    );

    const [amount, setAmount] = useState<string | null>(null);
    const [isVisible, setIsVisible] = useState(false);

    const prevTxs = useRef(txs);

    useEffect(() => {
        if (!descriptor || !symbol || !isSupportedEthStakingNetworkSymbol(symbol)) {
            prevTxs.current = txs;

            return;
        }

        const transfer = getChangedInternalTx(prevTxs.current, txs, descriptor, symbol);
        if (transfer && getInstantStakeType(transfer, descriptor, symbol) === 'unstake') {
            setAmount(formatNetworkAmount(transfer.amount ?? '0', symbol, false));
            setIsVisible(true);
        }

        prevTxs.current = txs;
    }, [txs, descriptor, symbol]);

    const dismiss = useCallback(() => setIsVisible(false), []);

    if (!isVisible || amount === null || !symbol) return null;

    return {
        amount,
        symbol,
        // Without a remainder in the queue there is nothing left to wait for.
        unstakingPeriodInDays: isPositiveBalance(unstaking) ? exitPeriodDays : null,
        dismiss,
    };
};
