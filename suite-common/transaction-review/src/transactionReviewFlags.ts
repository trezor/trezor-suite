import { type NetworkType } from '@suite-common/wallet-config';
import {
    type Account,
    type StakeType,
    type TransactionReviewOutput,
    type TronStakingFormState,
} from '@suite-common/wallet-types';
import {
    type EvmTransactionPurpose,
    isEvmApprovalTx,
    isEvmYieldTxByTextSignature,
} from '@trezor/network-ethereum-suite-common';
import { type GeneralPrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';

/** A Tron freeze or unstake, which the device confirms on its summary screen alone. */
export const getIsTronStakeFreeze = (
    networkType: NetworkType,
    tronStaking: TronStakingFormState | undefined,
) => networkType === 'tron' && (tronStaking?.kind === 'freeze' || tronStaking?.kind === 'unstake');

type GetIsTransactionReviewSummaryShownParams = {
    networkType: NetworkType;
    isBumpFeeRbfAction: boolean;
    isTronStakeFreeze: boolean;
};

/** Whether the review ends with the total row, which is also its last step. */
export const getIsTransactionReviewSummaryShown = ({
    networkType,
    isBumpFeeRbfAction,
    isTronStakeFreeze,
}: GetIsTransactionReviewSummaryShownParams) =>
    !(isBumpFeeRbfAction && networkType === 'bitcoin') &&
    (networkType !== 'tron' || isTronStakeFreeze);

/**
 * The native currency of a network Suite has no account for (a Connect call on an unknown chain),
 * which amounts are then shown in.
 */
export const getPlaceholderAccountNativeToken = (
    account: Pick<Account, 'accountType'>,
    precomposedTx: GeneralPrecomposedTransactionFinal,
) =>
    account.accountType === 'placeholder' && 'nativeToken' in precomposedTx
        ? precomposedTx.nativeToken
        : undefined;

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
