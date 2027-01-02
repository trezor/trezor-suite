import { useMemo } from 'react';

import { type NetworkType, getNetwork } from '@suite-common/wallet-config';
import { type AmountUnit, asAmountSubunit, subunitsToUnits } from '@suite-common/wallet-utils';
import { type FeeLevel } from '@trezor/connect';
import {
    type PrecomposedLevels,
    type PrecomposedLevelsCardano,
} from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

export type FeeOptionType = {
    value: FeeLevel['label'];
    blocks?: number;
    feePerUnit?: string;
    networkAmount: AmountUnit | null;
    feePerTx?: string; // Solana specific
    // EIP-1559
    maxFeePerGas?: string;
    maxPriorityFeePerGas?: string;
    baseFeePerGas?: string;
};

export type UseNetworkFeeOptionsProps = {
    networkType: NetworkType;
    networkSymbol: NetworkSymbol;
    levels: FeeLevel[];
    composedLevels?: PrecomposedLevels | PrecomposedLevelsCardano | null;
};

export function useNetworkFeeOptions({
    networkType,
    networkSymbol,
    levels,
    composedLevels,
}: UseNetworkFeeOptionsProps): FeeOptionType[] {
    return useMemo(
        () =>
            levels
                .filter(level => level.label !== 'custom')
                .map(level => {
                    const transactionInfo = composedLevels?.[level.label];
                    const composed =
                        transactionInfo && transactionInfo.type !== 'error'
                            ? transactionInfo
                            : undefined;

                    return {
                        ...level,
                        value: level.label,
                        networkAmount: composed
                            ? subunitsToUnits({
                                  value: asAmountSubunit(new BigNumber(composed.fee)),
                                  symbol: networkSymbol,
                                  decimals: getNetwork(networkSymbol)?.decimals,
                              })
                            : null,
                        ...(networkType === 'bitcoin' &&
                            composed && { feePerUnit: composed.feePerByte }),
                        // Needed only for Solana because of fee estimation on compose Tx
                        ...(networkType === 'solana' && composed && { feePerTx: composed.fee }),
                    };
                }),
        [levels, networkType, networkSymbol, composedLevels],
    );
}
