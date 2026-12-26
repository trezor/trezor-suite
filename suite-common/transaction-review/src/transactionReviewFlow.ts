import {
    type Account,
    type FormState,
    type StakeType,
    type TransactionReviewOutput,
} from '@suite-common/wallet-types';
import { getStakeType, isRbfBumpFeeTransaction } from '@suite-common/wallet-utils';
import {
    type EvmTransactionPurpose,
    getEvmTransactionPurpose,
    isEvmApprovalTx,
    isEvmYieldTxByTextSignature,
} from '@trezor/network-ethereum-suite-common';
import { type GeneralPrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';

type GetTransactionReviewFlowParams = {
    account: Pick<Account, 'accountType' | 'symbol'>;
    precomposedTx: GeneralPrecomposedTransactionFinal;
    precomposedForm: FormState;
};

/** What kind of transaction is in review, read once from the composed transaction and its form. */
export const getTransactionReviewFlow = ({
    account,
    precomposedTx,
    precomposedForm,
}: GetTransactionReviewFlowParams) => ({
    stakeType: getStakeType(precomposedForm) ?? undefined,
    // Resolved from the full context, not the calldata alone, so a WETH deposit()/withdraw() is
    // classified as wrap/unwrap, whose rows mirror the device's clear-signing screens.
    evmTxType: getEvmTransactionPurpose({
        networkSymbol: account.symbol,
        to: precomposedTx.outputs.find(
            output => 'address' in output && typeof output.address === 'string',
        )?.address,
        data: precomposedForm.transactionData,
    }),
    isRbfAction: isRbfBumpFeeTransaction(precomposedTx),
    isTrading: !!precomposedForm.trading,
    // The native currency of a network Suite has no account for (a Connect call on an unknown
    // chain), which amounts are then shown in.
    nativeToken:
        account.accountType === 'placeholder' && 'nativeToken' in precomposedTx
            ? precomposedTx.nativeToken
            : undefined,
});

export type TransactionReviewFlow = ReturnType<typeof getTransactionReviewFlow>;

type GetIsVerifyAddressStepParams = {
    outputs: TransactionReviewOutput[];
    isFirstStep: boolean;
    hasSignedTx: boolean;
    /** The recipient is an address of any account Suite knows, of this wallet or another. */
    isRecipientOwnAccount: boolean;
    isTrading: boolean;
    stakeType?: StakeType;
    evmTxType?: EvmTransactionPurpose;
    transactionData?: string;
};

/**
 * Whether the review opens with the prompt to compare the recipient address with the device,
 * instead of the rows. Only a payment to an address Suite does not know starts with it.
 */
export const getIsVerifyAddressStep = ({
    outputs,
    isFirstStep,
    hasSignedTx,
    isRecipientOwnAccount,
    isTrading,
    stakeType,
    evmTxType,
    transactionData,
}: GetIsVerifyAddressStepParams) =>
    outputs[0]?.type === 'address' &&
    isFirstStep &&
    !hasSignedTx &&
    !isRecipientOwnAccount &&
    !isTrading &&
    !stakeType &&
    !isEvmApprovalTx(transactionData) &&
    !isEvmYieldTxByTextSignature(evmTxType) &&
    evmTxType !== 'claim';

type GetIsTxValidityTimerShownParams = {
    deadline: number;
    shouldCheckTxTimeValidity: boolean;
    isFirstStep: boolean;
    hasSignedTx: boolean;
    isInternalTransfer: boolean;
    isTrading: boolean;
    stakeType: StakeType | null;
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
