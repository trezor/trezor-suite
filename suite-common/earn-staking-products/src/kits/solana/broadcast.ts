import {
    type ComposedStakingStep,
    type SignedStakingStep,
    type StakingAccount,
    type StakingBroadcastResult,
    type StakingPendingTransaction,
} from '@suite-common/earn-staking-common';
import { SOLANA_BLOCKHASH_VALIDITY_BLOCKS } from '@trezor/network-solana/constants';
import { BigNumber } from '@trezor/utils';

import {
    type SolanaKitBlockchainDep,
    type SolanaStakeOperation,
    parseSolanaSignedPayload,
    parseSolanaUnsignedTx,
} from './types';
import { ZERO_STAKING_AMOUNT, toStakingAmount } from '../../utils/stakingAmounts';
import { pushStakingTransaction } from '../pushStakingTransaction';

export type BroadcastSolanaTransactionParams = {
    account: StakingAccount;
    composedStep: ComposedStakingStep;
    signedStep: SignedStakingStep;
    isMevProtectionEnabled: boolean;
    stakeOperation: SolanaStakeOperation;
};

type ToSolanaPendingTransactionParams = Pick<
    BroadcastSolanaTransactionParams,
    'account' | 'composedStep' | 'signedStep' | 'stakeOperation'
>;

const toSolanaPendingTransaction = ({
    account,
    composedStep,
    signedStep,
    stakeOperation,
}: ToSolanaPendingTransactionParams): StakingPendingTransaction => {
    const { meta } = parseSolanaUnsignedTx(composedStep.unsignedTx);
    const { lastValidBlockHeight } = parseSolanaSignedPayload(signedStep.signedPayload);

    return {
        type: 'sent',
        amount:
            stakeOperation === 'stake'
                ? toStakingAmount(new BigNumber(meta.deviceAmountLamports).plus(meta.feeLamports))
                : ZERO_STAKING_AMOUNT,
        fee: meta.feeLamports,
        targets: [],
        tokens: [],
        internalTransfers:
            stakeOperation === 'claim'
                ? [
                      {
                          type: 'recv',
                          from: '',
                          to: account.descriptor,
                          amount: meta.deviceAmountLamports,
                      },
                  ]
                : [],
        solanaSpecific: {
            status: 'pending',
            stakeOperation: { type: stakeOperation, amount: meta.deviceAmountLamports },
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
            vout: [],
            size: 0,
            totalInput: '0',
            totalOutput: '0',
        },
        // The stored Solana height is the last valid height of the latest blockhash, which runs
        // SOLANA_BLOCKHASH_VALIDITY_BLOCKS ahead of the height at which this tx's blockhash expires.
        deadline: lastValidBlockHeight + SOLANA_BLOCKHASH_VALIDITY_BLOCKS,
    };
};

export const broadcastSolanaTransaction = (
    params: BroadcastSolanaTransactionParams,
    deps: SolanaKitBlockchainDep,
): Promise<StakingBroadcastResult> =>
    pushStakingTransaction(
        {
            account: params.account,
            serializedTx: params.signedStep.serializedTx,
            identity: undefined,
            isMevProtectionEnabled: params.isMevProtectionEnabled,
            getPendingTransaction: () => toSolanaPendingTransaction(params),
        },
        deps,
    );
