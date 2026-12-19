import {
    type ComposedStakingStep,
    STAKING_PRODUCT_ERROR_CODES,
    type SignedStakingStep,
    type StakingAccount,
    type StakingBroadcastResult,
    type StakingPendingTransaction,
} from '@suite-common/earn-staking-common';
import {
    SOLANA_BLOCKHASH_VALIDITY_BLOCKS,
    SOLANA_PUSH_ERROR_CODES,
} from '@trezor/network-solana/constants';
import { BigNumber } from '@trezor/utils';

import { loadSolanaRuntime } from './connection';
import {
    type SolanaKitBlockchainDep,
    type SolanaStakeOperation,
    parseSolanaSignedPayload,
    parseSolanaUnsignedTx,
} from './types';
import { ZERO_STAKING_AMOUNT, toStakingAmount } from '../../utils/stakingAmounts';
import {
    type StakingPushFailure,
    type StakingPushRecovery,
    pushStakingTransaction,
} from '../pushStakingTransaction';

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

// The transport confirms a transaction the node already holds, so a push that fails is one it
// could not confirm, under a code that says why.
const recoverSolanaPushFailure =
    (serializedTx: string) =>
    async ({ code }: StakingPushFailure): Promise<StakingPushRecovery> => {
        switch (code) {
            // Accepted or possibly sent, it may still land: signing again could put a second
            // transaction on chain, so the step is broadcast with its placeholder, which drops at
            // its deadline otherwise.
            case SOLANA_PUSH_ERROR_CODES.confirmationUnknown: {
                const runtime = await loadSolanaRuntime();

                return { txid: runtime.getTransactionSignature(serializedTx) };
            }
            case SOLANA_PUSH_ERROR_CODES.blockhashExpired:
                return { code: STAKING_PRODUCT_ERROR_CODES.transactionExpired };
            case SOLANA_PUSH_ERROR_CODES.transactionFailed:
                return { code: STAKING_PRODUCT_ERROR_CODES.transactionFailed };
            case SOLANA_PUSH_ERROR_CODES.connectionLost:
                return { code: STAKING_PRODUCT_ERROR_CODES.backendUnavailable };
            default:
                return null;
        }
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
            recoverFailure: recoverSolanaPushFailure(params.signedStep.serializedTx),
        },
        deps,
    );
