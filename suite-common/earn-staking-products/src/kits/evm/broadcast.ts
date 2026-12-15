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
import { ensureHexPrefix, getEvmTransactionHash } from '@trezor/network-ethereum-suite-common';

import {
    type StakingPushFailure,
    type StakingPushRecovery,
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
    const { selectedGasLimit, fee, rates } = getEvmSelectedFee(composedStep, feeLevel);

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
            ...toEvmHistoryGasPrices(rates),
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
    { pattern: /insufficient funds/i, code: STAKING_PRODUCT_ERROR_CODES.insufficientFunds },
] as const;

const recoverEvmPushFailure =
    (serializedTx: string) =>
    ({ message }: StakingPushFailure): StakingPushRecovery => {
        if (/already known/i.test(message)) {
            return { txid: getEvmTransactionHash(serializedTx) };
        }

        const refusal = EVM_PUSH_REFUSALS.find(({ pattern }) => pattern.test(message));

        if (refusal === undefined) {
            return null;
        }

        return { code: refusal.code };
    };

const findSignedTransaction = (
    transactions: readonly StakingTransaction[],
    txid: string,
): StakingTransaction | undefined =>
    transactions.find(transaction => transaction.txid.toLowerCase() === txid);

export const broadcastEvmTransaction = async (
    params: BroadcastEvmTransactionParams,
    deps: EvmKitBlockchainDep,
): Promise<StakingBroadcastResult> => {
    const txid = getEvmTransactionHash(params.signedStep.serializedTx);
    const signedTransaction = findSignedTransaction(params.transactions, txid);

    // Mined, the chain rejected it: sending the bytes again cannot change that, signing again can.
    if (signedTransaction?.type === 'failed') {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.transactionFailed);
    }

    if (signedTransaction !== undefined) {
        return { txid, pendingTransaction: null };
    }

    return await pushStakingTransaction(
        {
            account: params.account,
            serializedTx: params.signedStep.serializedTx,
            identity: params.account.deviceState,
            isMevProtectionEnabled: params.isMevProtectionEnabled,
            getPendingTransaction: () => toEvmPendingTransaction(params),
            recoverFailure: recoverEvmPushFailure(params.signedStep.serializedTx),
        },
        deps,
    );
};
