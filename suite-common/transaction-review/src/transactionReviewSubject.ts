import { type TrezorDevice } from '@suite-common/suite-types';
import {
    type Account,
    type TransactionReviewForm,
    type TransactionReviewOutput,
} from '@suite-common/wallet-types';
import {
    getDecreaseOutputId,
    getFee,
    isDeviceReviewOnlyTransaction,
} from '@suite-common/wallet-utils';
import type { TokenInfo } from '@trezor/blockchain-link-types';
import {
    hasEip1559MaxPriorityFee,
    isEip1559,
    isEvmApprovalTx,
    isEvmYieldTxByTextSignature,
} from '@trezor/network-ethereum-suite-common';
import { type GeneralPrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';

import { type TransactionReviewFlow, getTransactionReviewFlow } from './transactionReviewFlow';
import { getCanTransactionReviewStepBack } from './transactionReviewStep';
import { type TransactionReviewTotal, getTransactionReviewTotal } from './transactionReviewTotal';

/**
 * What happens to the signed transaction: Suite sends it, hands it to the user to copy or
 * download, or returns it to the app that asked for the signature.
 */
export type TransactionReviewAfterSigning = 'broadcast' | 'export' | 'return';

/**
 * What is being signed, as the review shows it. The review reads this and nothing else: where the
 * transaction comes from, and the form that may have composed it, stay with its source.
 */
export type TransactionReviewSubject = {
    account: Account;
    /** The transaction itself, for the raw details and the Tron fee breakdown. */
    tx: GeneralPrecomposedTransactionFinal;
    flow: TransactionReviewFlow;
    /** One row per screen the device confirms. */
    rows: TransactionReviewOutput[];
    /** The summary the review ends with, when the device shows one. */
    total: TransactionReviewTotal | undefined;
    /** The token the transaction is about, when it is about one. */
    token: TokenInfo | undefined;
    fee: {
        /** The rate the header shows: per byte, per gas or the whole fee, by the network. */
        rate: string | undefined;
        /** As composed, to tell which fee level the transaction took. */
        feePerUnit: string;
        /** The gas limit, or the compute unit limit on Solana. */
        limit: string | undefined;
        /** The limit the user set themselves, which Tron may raise to its own estimate. */
        enteredLimit: string | undefined;
        isEip1559: boolean;
        maxPriorityFeePerGas: string | undefined;
        ethereumNonce: string | undefined;
    };
    afterSigning: TransactionReviewAfterSigning;
    /** Suite cannot break the transaction down into rows and only points at the device. */
    isDeviceReviewOnly: boolean;
    /** A repeated output confirmation means the user went back from the amount on the device. */
    canStepBack: boolean;
    /** An RBF that decreases an output confirms it twice (address, then amount) in one step. */
    hasDecreasedOutput: boolean;
    /** The review opens with a prompt to compare the recipient address with the device. */
    isAddressVerifiedFirst: boolean;
    /** The recipient as the user entered it, which may be a name that resolved to an address. */
    enteredRecipient: { address: string; resolvedAddress?: string } | undefined;
    createdTimestamp: number;
};

export type GetTransactionReviewSubjectParams = {
    account: Account;
    device: TrezorDevice;
    precomposedTx: GeneralPrecomposedTransactionFinal;
    /** What the source knows of the form: all of it for a Suite flow, little for a Connect call. */
    precomposedForm: TransactionReviewForm;
    /** The nonce the source signs with, which is its own to resolve. */
    ethereumNonce: string | undefined;
    afterSigning: TransactionReviewAfterSigning;
    rows: TransactionReviewOutput[];
};

/** Describes the transaction a source asks to review. */
export const getTransactionReviewSubject = ({
    account,
    device,
    precomposedTx: tx,
    precomposedForm: form,
    ethereumNonce,
    afterSigning,
    rows,
}: GetTransactionReviewSubjectParams): TransactionReviewSubject => {
    const composed = { account, device, precomposedTx: tx, precomposedForm: form };
    const flow = getTransactionReviewFlow(composed);
    const [recipient] = form.outputs ?? [];

    return {
        account,
        tx,
        flow,
        rows,
        total: getTransactionReviewTotal(composed),
        token: tx.token,
        fee: {
            rate: getFee(account.networkType, tx),
            feePerUnit: tx.feePerByte,
            limit: tx.feeLimit,
            enteredLimit: form.feeLimit,
            isEip1559: isEip1559(tx),
            maxPriorityFeePerGas: hasEip1559MaxPriorityFee(tx)
                ? tx.maxPriorityFeePerGas
                : undefined,
            ethereumNonce,
        },
        afterSigning,
        isDeviceReviewOnly: isDeviceReviewOnlyTransaction(tx),
        canStepBack: getCanTransactionReviewStepBack({
            networkType: account.networkType,
            outputs: rows,
            transactionData: form.transactionData,
        }),
        hasDecreasedOutput: typeof getDecreaseOutputId(tx, form) === 'number',
        // Only a payment the user addressed themselves starts with the address prompt.
        isAddressVerifiedFirst:
            rows[0]?.type === 'address' &&
            !flow.isTrading &&
            !flow.stakeType &&
            !isEvmApprovalTx(form.transactionData) &&
            !isEvmYieldTxByTextSignature(flow.evmTxType) &&
            flow.evmTxType !== 'claim',
        enteredRecipient: recipient?.address
            ? { address: recipient.address, resolvedAddress: recipient.resolvedAddress }
            : undefined,
        createdTimestamp: tx.createdTimestamp ?? 0,
    };
};
