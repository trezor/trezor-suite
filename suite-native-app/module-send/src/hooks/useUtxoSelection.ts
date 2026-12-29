import { useMemo } from 'react';

import { useAtom } from 'jotai';

import { type AccountKey } from '@suite-common/wallet-types';
import { type Utxo } from '@trezor/blockchain-link-types';
import { BigNumber } from '@trezor/utils';

import { selectedUtxosAtom } from '../atoms/coinControlAtoms';

type UseUtxoSelectionReturn = {
    totalSelectedAmount: BigNumber;
    isCoinControlEnabled: boolean;
    selectedUtxos: Utxo[];
    setSelectedUtxos: (utxos: Utxo[]) => void;
};

export const useUtxoSelection = (accountKey: AccountKey): UseUtxoSelectionReturn => {
    const [selectedUtxosMap, setSelectedUtxosMap] = useAtom(selectedUtxosAtom);

    const selectedUtxos = useMemo(
        () => selectedUtxosMap[accountKey] || [],
        [selectedUtxosMap, accountKey],
    );

    const isCoinControlEnabled = useMemo(() => selectedUtxos.length > 0, [selectedUtxos]);
    const totalSelectedAmount = useMemo(
        () => selectedUtxos.reduce((acc, utxo) => BigNumber(acc).plus(utxo.amount), BigNumber(0)),
        [selectedUtxos],
    );

    const setSelectedUtxos = (utxos: Utxo[]) => {
        setSelectedUtxosMap(prev => ({
            ...prev,
            [accountKey]: utxos,
        }));
    };

    return {
        totalSelectedAmount,
        isCoinControlEnabled,
        selectedUtxos,
        setSelectedUtxos,
    };
};
