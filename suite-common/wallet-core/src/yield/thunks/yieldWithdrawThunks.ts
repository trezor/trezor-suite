import { getNetwork } from '@suite-common/wallet-config';
import { asEvmAddress } from '@trezor/network-ethereum-suite-common';
import { createThunk } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import {
    type ComposeYieldEvmTransactionErrorReason,
    type ComposeYieldEvmTransactionThunkState,
    composeYieldEvmTransactionThunk,
} from './composeYieldEvmTransactionThunk';
import {
    buildYieldWithdrawCalldata,
    getYieldVaultAddress,
    getYieldWithdrawalLimit,
} from '../utils/yieldUtils';
import { YIELD_PREFIX } from '../yieldConstants';
import type { YieldFlowResolvedData, YieldWithdrawOperation } from '../yieldTypes';

export type ComposeYieldWithdrawErrorReason =
    | ComposeYieldEvmTransactionErrorReason
    | 'missing-vault-address'
    | 'vault-chain-mismatch'
    | 'withdrawal-unavailable';

export type ComposeYieldWithdrawResult =
    | {
          type: 'action-ready';
          unsignedTransaction: string;
      }
    | {
          type: 'error';
          reason: ComposeYieldWithdrawErrorReason;
      };

type ComposeYieldWithdrawTransactionPayload = {
    flowData: YieldFlowResolvedData;
    amount: string;
    operation: YieldWithdrawOperation;
};

export const isYieldWithdrawFeeError = (reason: ComposeYieldWithdrawErrorReason) =>
    reason === 'fee-estimation-failed' || reason === 'missing-fee-level';

export type ComposeYieldWithdrawTransactionThunkState = ComposeYieldEvmTransactionThunkState;

export const composeYieldWithdrawTransactionThunk = createThunk<
    ComposeYieldWithdrawResult,
    ComposeYieldWithdrawTransactionPayload,
    {
        state: ComposeYieldWithdrawTransactionThunkState;
    }
>(
    `${YIELD_PREFIX}/thunk/composeWithdrawTransaction`,
    async ({ flowData, amount, operation }, { dispatch }) => {
        const { account, vault } = flowData;

        if (account.networkType !== 'ethereum') {
            return { type: 'error', reason: 'unsupported-network' } as const;
        }

        const vaultAddress = getYieldVaultAddress(flowData);

        if (!vaultAddress) {
            return { type: 'error', reason: 'missing-vault-address' } as const;
        }

        const network = getNetwork(account.symbol);

        if (!network.chainId) {
            return { type: 'error', reason: 'missing-chain-id' } as const;
        }

        if (vault.chainId !== network.chainId) {
            return { type: 'error', reason: 'vault-chain-mismatch' } as const;
        }

        const limit = getYieldWithdrawalLimit(vault);
        if (
            limit.type === 'unavailable' ||
            (limit.type === 'partial' &&
                new BigNumber(amount).gt(operation === 'redeem' ? limit.shares : limit.amount))
        ) {
            return { type: 'error', reason: 'withdrawal-unavailable' } as const;
        }

        const ownerAddress = asEvmAddress(account.descriptor);

        const calldata = buildYieldWithdrawCalldata({
            amount,
            flowData,
            ownerAddress,
            receiverAddress: ownerAddress,
            operation,
        });

        return await dispatch(
            composeYieldEvmTransactionThunk({ account, to: vaultAddress, data: calldata }),
        ).unwrap();
    },
);
