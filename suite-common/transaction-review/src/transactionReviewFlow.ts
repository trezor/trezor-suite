import { isApprovalFlowSupported } from '@suite-common/device';
import { type TrezorDevice } from '@suite-common/suite-types';
import {
    type Account,
    type StakeType,
    type TransactionReviewForm,
} from '@suite-common/wallet-types';
import {
    getStakeType,
    isRbfBumpFeeTransaction,
    isRbfTransaction,
} from '@suite-common/wallet-utils';
import {
    getEvmTransactionPurpose,
    isEvmApprovalTxByTextSignature,
    isEvmYieldTxByTextSignature,
} from '@trezor/network-ethereum-suite-common';
import { type GeneralPrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';

type GetTransactionReviewFlowParams = {
    account: Pick<Account, 'accountType' | 'symbol'>;
    device: TrezorDevice;
    precomposedTx: GeneralPrecomposedTransactionFinal;
    precomposedForm: TransactionReviewForm;
};

/**
 * The flow that composed the transaction, which words its review rows in its own way. A plain
 * `payment` shows the rows as the device does.
 */
export type TransactionReviewFlowKind =
    'approval' | 'staking' | 'vault' | 'claim' | 'wrap' | 'tronResource' | 'payment';

/** What kind of transaction is in review, read once from the composed transaction and its form. */
export const getTransactionReviewFlow = ({
    account,
    device,
    precomposedTx,
    precomposedForm,
}: GetTransactionReviewFlowParams) => {
    const { tronStaking } = precomposedForm;
    const stakeType = getStakeType(precomposedForm) ?? undefined;
    // Resolved from the full context, not the calldata alone, so a WETH deposit()/withdraw() is
    // classified as wrap/unwrap, whose rows mirror the device's clear-signing screens.
    const evmTxType = getEvmTransactionPurpose({
        networkSymbol: account.symbol,
        to: precomposedTx.outputs.find(
            output => 'address' in output && typeof output.address === 'string',
        )?.address,
        data: precomposedForm.transactionData,
    });

    const getKind = (): TransactionReviewFlowKind => {
        // Firmware without the approval screens reviews an approval as a plain contract call.
        if (isEvmApprovalTxByTextSignature(evmTxType)) {
            return isApprovalFlowSupported(device) ? 'approval' : 'payment';
        }
        if (stakeType) return 'staking';
        if (isEvmYieldTxByTextSignature(evmTxType)) return 'vault';
        if (evmTxType === 'claim') return 'claim';
        if (evmTxType === 'wrap' || evmTxType === 'unwrap') return 'wrap';
        if (tronStaking?.kind === 'freeze' || tronStaking?.kind === 'unstake') {
            return 'tronResource';
        }

        return 'payment';
    };

    return {
        kind: getKind(),
        stakeType,
        evmTxType,
        isRbfAction: isRbfBumpFeeTransaction(precomposedTx),
        rbfType: isRbfTransaction(precomposedTx) ? precomposedTx.rbfType : undefined,
        isTrading: !!precomposedForm.trading,
        tradingSection: precomposedForm.trading?.activeSection,
        tronStakingKind: tronStaking?.kind,
        // The native currency of a network Suite has no account for (a Connect call on an unknown
        // chain), which amounts are then shown in.
        nativeToken:
            account.accountType === 'placeholder' && 'nativeToken' in precomposedTx
                ? precomposedTx.nativeToken
                : undefined,
    };
};

export type TransactionReviewFlow = ReturnType<typeof getTransactionReviewFlow>;

type GetIsTxValidityTimerShownParams = {
    deadline: number;
    shouldCheckTxTimeValidity: boolean;
    isFirstStep: boolean;
    hasSignedTx: boolean;
    isInternalTransfer: boolean;
    isTrading: boolean;
    stakeType: StakeType | undefined;
};

/**
 * Whether the countdown to the transaction's expiry is shown in the review's header. On the first
 * step of a payment it is part of the address prompt instead.
 */
export const getIsTxValidityTimerShown = ({
    deadline,
    shouldCheckTxTimeValidity,
    isFirstStep,
    hasSignedTx,
    isInternalTransfer,
    isTrading,
    stakeType,
}: GetIsTxValidityTimerShownParams) =>
    shouldCheckTxTimeValidity &&
    deadline > Date.now() &&
    (isInternalTransfer || !isFirstStep || hasSignedTx || !!stakeType || isTrading);
