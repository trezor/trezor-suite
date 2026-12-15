import { isApprovalFlowSupported } from '@suite-common/device';
import { type TrezorDevice } from '@suite-common/suite-types';
import { type Account, type FormState } from '@suite-common/wallet-types';
import {
    getIsUpdatedEthereumSendFlow,
    getIsUpdatedSendFlow,
    isClearSignedEvmTradingSwapTransaction,
    isClearSignedWrappedNativeTransaction,
} from '@suite-common/wallet-utils';
import type { TokenInfo } from '@trezor/blockchain-link-types';
import {
    getEvmTransactionTextSignature,
    isEvmApprovalTx,
    isEvmYieldTxByTextSignature,
} from '@trezor/network-ethereum-suite-common';
import { type GeneralPrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { BigNumber } from '@trezor/utils';

import { type TransactionReviewFlow, getTransactionReviewFlow } from './transactionReviewFlow';

type TronResource = 'bandwidth' | 'energy';

export type TransactionReviewTotalLine =
    | {
          /** Names the line for tests; an amount without the fee is still the `total` line. */
          id: 'amount' | 'total' | 'fee';
          /** What the amount is, which decides its label. */
          kind:
              | 'amount'
              | 'totalAmount'
              | 'total'
              | 'fee'
              | 'maxFee'
              | 'includingFee'
              | 'feeIncludingRent';
          value: string;
          token?: TokenInfo;
      }
    | { id: 'resource'; kind: 'tronResource'; resource: TronResource };

export type TransactionReviewTotal = {
    title: 'networkFee' | 'summary' | 'totalIncludingFee';
    lines: TransactionReviewTotalLine[];
};

type GetTransactionReviewTotalParams = {
    account: Account;
    device: TrezorDevice;
    precomposedTx: GeneralPrecomposedTransactionFinal;
    precomposedForm: FormState;
};

type GetLinesParams = GetTransactionReviewTotalParams & {
    flow: TransactionReviewFlow;
    tronResource: TronResource | undefined;
    isClearSignedTradingSwap: boolean;
    isClearSignedWrapUnwrap: boolean;
};

const getLines = ({
    account,
    device,
    precomposedTx,
    precomposedForm,
    flow: { isRbfAction, stakeType, nativeToken },
    tronResource,
    isClearSignedTradingSwap,
    isClearSignedWrapUnwrap,
}: GetLinesParams): TransactionReviewTotalLine[] => {
    const { networkType } = account;
    const isEthereum = networkType === 'ethereum';
    const isSolana = networkType === 'solana';
    const hasMaxFee = isEthereum || networkType === 'stellar';
    const { token, fee, totalSpent } = precomposedTx;
    const amountWithoutFee = new BigNumber(totalSpent).minus(fee).toString();
    const evmTxType = getEvmTransactionTextSignature(precomposedForm.transactionData);
    const isYieldOrClaimOperation = isEvmYieldTxByTextSignature(evmTxType) || evmTxType === 'claim';

    const getIncludingFeeKind = () => {
        if (hasMaxFee) return 'maxFee';

        return isSolana ? 'feeIncludingRent' : 'includingFee';
    };

    if (tronResource) {
        return [
            { id: 'amount', kind: 'amount', value: amountWithoutFee },
            { id: 'resource', kind: 'tronResource', resource: tronResource },
        ];
    }

    if (precomposedForm.trading?.isSlip24Active || isClearSignedTradingSwap) {
        return [{ id: 'fee', kind: hasMaxFee ? 'maxFee' : 'fee', value: fee }];
    }

    if (getIsUpdatedEthereumSendFlow(device, networkType, stakeType)) {
        const feeLine: TransactionReviewTotalLine = {
            id: 'fee',
            kind: 'maxFee',
            value: fee,
            token: nativeToken,
        };

        const isFeeOnly =
            // A fee bump of anything but a stake does not know the amount.
            (isRbfAction && stakeType !== 'stake') ||
            (isEvmApprovalTx(precomposedForm.transactionData) && isApprovalFlowSupported(device)) ||
            isYieldOrClaimOperation ||
            // A clear-signed wrap/unwrap already confirms the amount on its own row, and the
            // device leaves it off its summary screen for the same reason.
            isClearSignedWrapUnwrap;

        return isFeeOnly
            ? [feeLine]
            : [
                  // The updated ethereum flow shows no total, only the amount without the fee.
                  {
                      id: 'amount',
                      kind: 'amount',
                      value: token ? totalSpent : amountWithoutFee,
                      token: token ?? nativeToken,
                  },
                  feeLine,
              ];
    }

    if (getIsUpdatedSendFlow(device)) {
        const isAmountWithoutFee = isEthereum || isSolana;

        return [
            {
                id: 'total',
                kind: isAmountWithoutFee ? 'amount' : 'totalAmount',
                value: token || !isAmountWithoutFee ? totalSpent : amountWithoutFee,
                token,
            },
            { id: 'fee', kind: getIncludingFeeKind(), value: fee },
        ];
    }

    const totalLine: TransactionReviewTotalLine = {
        id: 'total',
        kind: 'total',
        value: totalSpent,
        token,
    };

    return isYieldOrClaimOperation
        ? [totalLine, { id: 'fee', kind: getIncludingFeeKind(), value: fee }]
        : [totalLine];
};

/**
 * The last row of the review: what the device sums up before it signs. `undefined` where the
 * device shows no such screen: a bitcoin fee bump, and Tron apart from staking for a resource.
 */
export const getTransactionReviewTotal = (
    params: GetTransactionReviewTotalParams,
): TransactionReviewTotal | undefined => {
    const { account, device, precomposedTx, precomposedForm } = params;
    const { networkType } = account;
    const flow = getTransactionReviewFlow(params);
    const { tronStaking } = precomposedForm;
    const tronResource =
        networkType === 'tron' &&
        (tronStaking?.kind === 'freeze' || tronStaking?.kind === 'unstake')
            ? tronStaking.resource
            : undefined;

    if (
        (flow.isRbfAction && networkType === 'bitcoin') ||
        (networkType === 'tron' && !tronResource)
    ) {
        return undefined;
    }

    const isClearSignedTradingSwap = isClearSignedEvmTradingSwapTransaction({
        account,
        device,
        precomposedTx,
        transactionData: precomposedForm.transactionData,
        trading: precomposedForm.trading,
    });
    const isClearSignedWrapUnwrap = isClearSignedWrappedNativeTransaction({
        account,
        device,
        precomposedTx,
        transactionData: precomposedForm.transactionData,
    });

    const getTitle = (): TransactionReviewTotal['title'] => {
        // Both list the fee alone, so "Total including fee" would be misleading.
        if (isClearSignedTradingSwap || isClearSignedWrapUnwrap) return 'networkFee';
        if (precomposedForm.trading?.isSlip24Active || tronResource) return 'summary';

        return 'totalIncludingFee';
    };

    return {
        title: getTitle(),
        lines: getLines({
            ...params,
            flow,
            tronResource,
            isClearSignedTradingSwap,
            isClearSignedWrapUnwrap,
        }),
    };
};
