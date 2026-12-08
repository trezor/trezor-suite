import { getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import { ETH_CONTRACT_CALL_BACKUP_GAS_LIMIT } from '@suite-common/wallet-constants';
import {
    type Account,
    type FeeInfo,
    type FeeLevelLabel,
    type PrecomposedLevels,
} from '@suite-common/wallet-types';
import { findToken, getAccountIdentity } from '@suite-common/wallet-utils';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import TrezorConnect from '@trezor/connect';
import { asCoinSymbol } from '@trezor/connect-common';
import { createThunk } from '@trezor/redux-utils';
import { BigNumber, typedObjectFromEntries } from '@trezor/utils';

import { ALLOWANCE_MODULE_PREFIX } from './allowanceConstants';
import { ETHEREUM_ADJUST_GAS_LIMIT } from '../fees/feesUtils';
import { getEthereumFeeAmount } from '../send/sendFormEthereumThunks';
import { type ComposeFeeLevelsError } from '../send/sendFormTypes';

export interface ComposeAllowanceTransactionThunkParams {
    feeInfo: FeeInfo;
    account: Account;
    contract: string;
    data: string;
    selectedFee?: FeeLevelLabel;
    customFee?: {
        feeLimit: string;
        feePerUnit: string;
        maxFeePerGas?: string;
        maxPriorityFeePerGas?: string;
    };
}

export const composeAllowanceTransactionThunk = createThunk<
    PrecomposedLevels,
    ComposeAllowanceTransactionThunkParams,
    { rejectValue: ComposeFeeLevelsError }
>(
    `${ALLOWANCE_MODULE_PREFIX}/composeAllowanceTransactionThunk`,
    async ({ feeInfo, account, contract, selectedFee, customFee, data }, { rejectWithValue }) => {
        const token = findToken(account.tokens, contract);

        if (!token) {
            return rejectWithValue({
                error: 'fee-levels-compose-failed',
                message: 'Token not found in account tokens.',
            });
        }

        const estimatedFee = await TrezorBlockchain.estimateFee({
            coin: asCoinSymbol(account.symbol),
            identity: getAccountIdentity(account),
            request: {
                blocks: [2],
                specific: {
                    from: account.descriptor,
                    to: contract,
                    value: '0x0',
                    data,
                },
            },
        });

        let estimatedGasLimit: BigNumber;
        if (estimatedFee.success) {
            const { levels } = estimatedFee.payload;
            // @ts-expect-error: indexing with noUncheckedIndexedAccess
            const firstLevel: (typeof levels)[number] = levels[0];
            estimatedGasLimit = new BigNumber(
                firstLevel.feeLimit || ETH_CONTRACT_CALL_BACKUP_GAS_LIMIT,
            );
        } else {
            estimatedGasLimit = new BigNumber(ETH_CONTRACT_CALL_BACKUP_GAS_LIMIT);
        }

        const adjustedGasLimit = estimatedGasLimit
            .multipliedBy(ETHEREUM_ADJUST_GAS_LIMIT)
            .integerValue(BigNumber.ROUND_UP);

        const predefinedLevels = feeInfo.levels
            .filter(l => l.label !== 'custom')
            .map(l => ({ ...l, feeLimit: adjustedGasLimit.toFixed(0) }));

        if (selectedFee === 'custom' && customFee) {
            predefinedLevels.push({
                label: 'custom',
                feePerUnit: customFee.feePerUnit,
                feeLimit: customFee.feeLimit,
                maxFeePerGas: customFee.maxFeePerGas,
                maxPriorityFeePerGas: customFee.maxPriorityFeePerGas,
                blocks: -1,
            });
        }

        // The approval moves no tokens, so only the fee is checked against the balance.
        const response = await TrezorConnect.ethereumComposeTransaction({
            output: { type: 'payment', address: contract, amount: '0' },
            feeLevels: predefinedLevels,
            token,
            account: { availableBalance: account.availableBalance },
            data,
        });

        if (!response.success) {
            return rejectWithValue({
                error: 'fee-levels-compose-failed',
                message: response.error.message,
            });
        }

        const levels = typedObjectFromEntries(
            response.payload.map((tx, index) => {
                // @ts-expect-error: indexing with noUncheckedIndexedAccess
                const level: (typeof predefinedLevels)[number] = predefinedLevels[index];

                return [
                    level.label,
                    tx.type === 'error'
                        ? {
                              ...tx,
                              errorMessage: {
                                  id: tx.error,
                                  values: {
                                      feeAmount: getEthereumFeeAmount(level),
                                      networkDisplaySymbol: getNetworkDisplaySymbol(account.symbol),
                                  },
                              },
                          }
                        : { ...tx, estimatedFeeLimit: adjustedGasLimit.toFixed(0) },
                ];
            }),
        );

        return levels;
    },
);
