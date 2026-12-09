import { type ExternalOutput } from '@suite-common/wallet-types';
import { type TronAccountExtraData } from '@trezor/blockchain-link-types';
import { type TokenInfo } from '@trezor/connect';
import { type PrecomposedTransaction } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { calculateRawContractCall } from './calculateRawContractCall';
import { calculateTrc20Transfer } from './calculateTrc20Transfer';
import { calculateTrxTransfer } from './calculateTrxTransfer';
import { type EstimateFeeLevel } from './types';

export const calculate = (
    availableBalance: string,
    output: ExternalOutput,
    feeLevel: EstimateFeeLevel,
    networkSymbol: NetworkSymbol,
    bytes: number,
    hasMemo: boolean,
    token?: TokenInfo,
    isNewAccount?: boolean,
    userCallDataHex?: string,
    tronResources?: TronAccountExtraData,
): PrecomposedTransaction => {
    if (token) {
        return calculateTrc20Transfer(
            availableBalance,
            output,
            feeLevel,
            token,
            networkSymbol,
            bytes,
            hasMemo,
            tronResources,
        );
    }
    if (userCallDataHex) {
        return calculateRawContractCall(
            availableBalance,
            output,
            feeLevel,
            networkSymbol,
            bytes,
            hasMemo,
            tronResources,
        );
    }

    return calculateTrxTransfer(
        availableBalance,
        output,
        feeLevel,
        isNewAccount ?? false,
        bytes,
        hasMemo,
    );
};
