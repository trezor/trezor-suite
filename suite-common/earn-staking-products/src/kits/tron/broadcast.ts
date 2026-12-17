import {
    type ComposedStakingStep,
    type SignedStakingStep,
    type StakingAccount,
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
    getTronSignedTxid,
    parseTronUnsignedTx,
} from './types';
import { ZERO_STAKING_AMOUNT } from '../../utils/stakingAmounts';
import {
    type StakingPushFailure,
    type StakingPushFailureResolution,
    pushStakingTransaction,
    resolveKnownStakingTransaction,
    toOwnStakingVin,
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
    /** Runs when the node answers another txid than the signed one, which the result still carries. */
    onTxidMismatch?: (pushedTxid: string) => void;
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
            vin: toOwnStakingVin(account.descriptor),
            vout: [{ value: target.amount, n: 0, addresses, isAddress: true }],
            size: 0,
            totalInput: '0',
            totalOutput: target.amount,
        },
    };
};

// A retry after a lost push reply sends a transaction the node already holds, which it refuses as a
// duplicate; the step is then done under the txid it signed, as the EVM kit's "already known".
const resolveTronPushFailure =
    (txid: string) =>
    ({ message }: StakingPushFailure): StakingPushFailureResolution =>
        /DUP_TRANSACTION_ERROR/.test(message) ? { txid } : null;

export const broadcastTronContract = async (
    params: BroadcastTronContractParams,
    deps: TronKitBlockchainDep,
): Promise<StakingBroadcastResult> => {
    const txid = getTronSignedTxid(params.signedStep);
    const known = resolveKnownStakingTransaction({ transactions: params.transactions, txid });

    if (known !== null) {
        return known;
    }

    await params.beforePush?.(txid);

    const pushed = await pushStakingTransaction(
        {
            account: params.account,
            serializedTx: params.signedStep.serializedTx,
            identity: params.account.deviceState,
            isMevProtectionEnabled: params.isMevProtectionEnabled,
            getPendingTransaction: () => toTronPendingTransaction(params),
            resolveFailure: resolveTronPushFailure(txid),
        },
        deps,
    );

    if (pushed.txid !== txid) {
        params.onTxidMismatch?.(pushed.txid);
    }

    return { ...pushed, txid };
};
