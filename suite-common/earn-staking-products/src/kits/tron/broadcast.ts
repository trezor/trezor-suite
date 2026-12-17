import {
    type ComposedStakingStep,
    STAKING_PRODUCT_ERROR_CODES,
    type SignedStakingStep,
    type StakingAccount,
    StakingAdapterError,
    type StakingAmount,
    type StakingBroadcastResult,
    type StakingFeeLevelLabel,
    type StakingPendingTransaction,
    type StakingTransaction,
} from '@suite-common/earn-staking-common';
import { BigNumber } from '@trezor/utils';

import {
    type TronKitBlockchainDep,
    type TronStakingTransactionSpecific,
    parseTronSignedPayload,
    parseTronUnsignedTx,
} from './types';
import { ZERO_STAKING_AMOUNT } from '../../utils/stakingAmounts';
import {
    type StakingPushFailure,
    type StakingPushRecovery,
    pushStakingTransaction,
} from '../pushStakingTransaction';

/** The one target the placeholder names: the account for an amount it moves, the voted representatives for a vote. */
export type TronPendingTransactionTarget = {
    addresses: readonly string[];
    amount: StakingAmount;
};

export type BroadcastTronContractParams = {
    account: StakingAccount;
    composedStep: ComposedStakingStep;
    feeLevel: StakingFeeLevelLabel;
    signedStep: SignedStakingStep;
    transactions: readonly StakingTransaction[];
    isMevProtectionEnabled: boolean;
    /** Runs with the signed txid before the push; a throw stops the push. */
    beforePush?: (txid: string) => Promise<void>;
    target: TronPendingTransactionTarget;
    tronSpecific: TronStakingTransactionSpecific;
};

type ToTronPendingTransactionParams = Pick<
    BroadcastTronContractParams,
    'account' | 'composedStep' | 'feeLevel' | 'target' | 'tronSpecific'
>;

const toTronPendingTransaction = ({
    account,
    composedStep,
    feeLevel,
    target,
    tronSpecific,
}: ToTronPendingTransactionParams): StakingPendingTransaction => {
    const level = composedStep.feeLevels[feeLevel];

    if (level?.type !== 'final') {
        throw new Error(`The ${feeLevel} level of the step is not priced.`);
    }

    const { bandwidth } = parseTronUnsignedTx(composedStep.unsignedTx);
    const addresses = [...target.addresses];

    return {
        type: 'self',
        amount: ZERO_STAKING_AMOUNT,
        fee: level.fee,
        targets: [{ n: 0, addresses, isAddress: true, amount: target.amount }],
        tokens: [],
        internalTransfers: [],
        tronSpecific: {
            ...tronSpecific,
            ...(new BigNumber(level.fee).isZero() ? { bandwidthUsage: String(bandwidth) } : {}),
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
            vout: [{ value: target.amount, n: 0, addresses, isAddress: true }],
            size: 0,
            totalInput: '0',
            totalOutput: target.amount,
        },
    };
};

// A retry after a lost push reply sends a transaction the node already holds, which it refuses as a
// duplicate; the step is then done under the txid it signed, as the EVM kit's "already known".
const recoverTronPushFailure =
    (txid: string) =>
    ({ message }: StakingPushFailure): StakingPushRecovery =>
        /DUP_TRANSACTION_ERROR/.test(message) ? { txid } : null;

export const broadcastTronContract = async (
    params: BroadcastTronContractParams,
    deps: TronKitBlockchainDep,
): Promise<StakingBroadcastResult> => {
    const { txid } = parseTronSignedPayload(params.signedStep.signedPayload);
    const signedTransaction = params.transactions.find(transaction => transaction.txid === txid);

    if (signedTransaction?.type === 'failed') {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.transactionFailed);
    }

    if (signedTransaction !== undefined) {
        return { txid, pendingTransaction: null };
    }

    await params.beforePush?.(txid);

    return await pushStakingTransaction(
        {
            account: params.account,
            serializedTx: params.signedStep.serializedTx,
            identity: params.account.deviceState,
            isMevProtectionEnabled: params.isMevProtectionEnabled,
            getPendingTransaction: () => toTronPendingTransaction(params),
            recoverFailure: recoverTronPushFailure(txid),
        },
        deps,
    );
};
