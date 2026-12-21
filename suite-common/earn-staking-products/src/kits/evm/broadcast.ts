import {
    type ComposedStakingStep,
    STAKING_PRODUCT_ERROR_CODES,
    type SignedStakingStep,
    type StakingAccount,
    StakingAdapterError,
    type StakingBroadcastResult,
    type StakingFeeLevelLabel,
    type StakingPendingTransaction,
    type StakingTransaction,
} from '@suite-common/earn-staking-common';
import {
    ensureHexPrefix,
    getEvmTransactionHash,
    isEvmTransactionSignedByDescriptor,
} from '@trezor/network-ethereum-suite-common';

import {
    type StakingPushFailure,
    type StakingPushFailureResolution,
    pushStakingTransaction,
} from '../pushStakingTransaction';
import { getEvmSelectedFee, toEvmHistoryGasPrices } from './fee';
import { type EvmKitBlockchainDep, parseEvmUnsignedTx } from './types';

export type BroadcastEvmTransactionParams = {
    account: StakingAccount;
    composedStep: ComposedStakingStep;
    feeLevel: StakingFeeLevelLabel;
    signedStep: SignedStakingStep;
    isMevProtectionEnabled: boolean;
    transactions: readonly StakingTransaction[];
};

type ToEvmPendingTransactionParams = Pick<
    BroadcastEvmTransactionParams,
    'account' | 'composedStep' | 'feeLevel' | 'signedStep'
>;

const toEvmPendingTransaction = ({
    account,
    composedStep,
    feeLevel,
    signedStep,
}: ToEvmPendingTransactionParams): StakingPendingTransaction | null => {
    if (signedStep.details?.kind !== 'ethereum') {
        return null;
    }

    const unsignedTx = parseEvmUnsignedTx(composedStep.unsignedTx);
    const { selectedGasLimit, fee, gasPrices } = getEvmSelectedFee(composedStep, feeLevel);

    return {
        type: 'sent',
        amount: unsignedTx.value,
        fee,
        targets: [{ n: 0, addresses: [unsignedTx.to], isAddress: true, amount: unsignedTx.value }],
        tokens: [],
        internalTransfers: [],
        ethereumSpecific: {
            status: -1,
            nonce: parseInt(signedStep.details.nonce, 10),
            gasLimit: parseInt(selectedGasLimit, 10),
            ...toEvmHistoryGasPrices(gasPrices),
            data: ensureHexPrefix(unsignedTx.data),
        },
        details: {
            vin: [
                {
                    n: 0,
                    addresses: [account.descriptor],
                    isAddress: true,
                    isOwn: true,
                    isAccountOwned: true,
                },
            ],
            vout: [{ value: unsignedTx.value, n: 0, addresses: [unsignedTx.to], isAddress: true }],
            size: 0,
            totalInput: '0',
            totalOutput: unsignedTx.value,
        },
    };
};

const EVM_PUSH_REFUSALS = [
    { pattern: /nonce too low/i, code: STAKING_PRODUCT_ERROR_CODES.nonceTooLow },
    {
        pattern: /replacement transaction underpriced/i,
        code: STAKING_PRODUCT_ERROR_CODES.replacementUnderpriced,
    },
    { pattern: /insufficient funds/i, code: STAKING_PRODUCT_ERROR_CODES.insufficientBalance },
] as const;

const resolveEvmPushFailure =
    (txid: string) =>
    ({ message }: StakingPushFailure): StakingPushFailureResolution => {
        if (/already known/i.test(message)) {
            return { txid };
        }

        const refusal = EVM_PUSH_REFUSALS.find(({ pattern }) => pattern.test(message));

        if (refusal === undefined) {
            return null;
        }

        return { code: refusal.code };
    };

// The transaction the account's history already holds under the hash of the signed bytes.
const findKnownTransaction = (
    transactions: readonly StakingTransaction[],
    txid: string,
): StakingTransaction | undefined =>
    transactions.find(transaction => transaction.txid.toLowerCase() === txid);

type IsEvmNonceOccupiedParams = {
    transactions: readonly StakingTransaction[];
    descriptor: string;
    nonce: string;
    txid: string;
};

// Whether another transaction the account signed, pending or mined, took the nonce since the
// signing: a push could then replace a pending payment of the user's, or be refused as too low.
// A stranger's transaction at the same nonce says nothing about this account.
const isEvmNonceOccupied = ({
    transactions,
    descriptor,
    nonce,
    txid,
}: IsEvmNonceOccupiedParams): boolean =>
    transactions.some(
        transaction =>
            transaction.txid.toLowerCase() !== txid &&
            transaction.ethereumSpecific?.nonce === parseInt(nonce, 10) &&
            isEvmTransactionSignedByDescriptor(transaction.details, descriptor),
    );

export const broadcastEvmTransaction = async (
    params: BroadcastEvmTransactionParams,
    deps: EvmKitBlockchainDep,
): Promise<StakingBroadcastResult> => {
    const txid = getEvmTransactionHash(params.signedStep.serializedTx);
    const knownTransaction = findKnownTransaction(params.transactions, txid);

    // Mined, the chain rejected it: sending the bytes again cannot change that, signing again can,
    // so the step drops the signature and is prepared again on the refreshed account.
    if (knownTransaction?.type === 'failed') {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.transactionFailed, {
            isAccountStale: true,
        });
    }

    if (knownTransaction !== undefined) {
        return { txid, pendingTransaction: null };
    }

    // The nonce the device signed is taken by another own transaction: the review is void, so the
    // step is prepared and reviewed again at the next nonce instead of competing for this one.
    if (
        params.signedStep.details?.kind === 'ethereum' &&
        isEvmNonceOccupied({
            transactions: params.transactions,
            descriptor: params.account.descriptor,
            nonce: params.signedStep.details.nonce,
            txid,
        })
    ) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.nonceOccupied, {
            isAccountStale: true,
        });
    }

    return await pushStakingTransaction(
        {
            account: params.account,
            serializedTx: params.signedStep.serializedTx,
            identity: params.account.deviceState,
            isMevProtectionEnabled: params.isMevProtectionEnabled,
            getPendingTransaction: () => toEvmPendingTransaction(params),
            resolveFailure: resolveEvmPushFailure(txid),
        },
        deps,
    );
};
