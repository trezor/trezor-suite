import {
    address,
    appendTransactionMessageInstruction,
    createNoopSigner,
    isSolanaError,
    partiallySignTransactionMessageWithSigners,
} from '@solana/kit';

import type { SolanaNetworkSymbol } from '@trezor/network-solana-types';
import { getLoggableError, serializeError } from '@trezor/utils';

import {
    EVERSTAKE_SOLANA_DEVNET_VALIDATOR,
    EVERSTAKE_SOLANA_MAINNET_VALIDATOR,
    EVERSTAKE_VOTER_PUBKEYS,
    MAX_CLAIM_ACCOUNTS,
    STAKE_ACCOUNT_V2_SIZE,
    StakeState,
} from '../constants';
import { selectSolanaUnstakeStakeAccounts } from '../staking';
import type {
    Account,
    Address,
    Blockhash,
    ClaimParams,
    ClaimResponse,
    Delegations,
    Params,
    PrepareClaimSolTxParams,
    PrepareStakeSolTxParams,
    PrepareStakeSolTxResponse,
    PrepareUnstakeSolTxParams,
    Rpc,
    RpcMainnet,
    SolanaRpcApiMainnet,
    SolanaSourceStakeAccount,
    SolanaStakingAccount,
    SolanaTxMeta,
    StakeParams,
    StakeResponse,
    StakeStateAccount,
    UnstakeParams,
    UnstakeResponse,
} from '../types';
import { createTransactionShim } from './shim';
import {
    baseTx,
    createAccountWithSeedTx,
    getDeactivateInstructionWithSysvars,
    getDelegateStakeInstructionWithSysvars,
    getDelegations,
    getFeeSummary,
    getStakingParams,
    getWithdrawInstructionWithSysvars,
    isCompilableTransactionMessage,
    isLockupInForce,
    isStake,
    split,
    stakeAccountState,
    timestampInSec,
    toLamports,
} from './stakingUtils';

/** @see {@link file://./../../../../suite-common/wallet-core/src/staking/shared/stakingConstants.ts}  */
const WALLET_SDK_SOURCE = '1';

class InsufficientActiveStakeError extends Error {
    constructor() {
        super('Active stake less than requested');
    }
}

class InvalidUnstakeSplitError extends Error {
    constructor() {
        super('Unstake amount cannot be split into valid stake accounts');
    }
}

const INVALID_FEE_RESULT: PrepareStakeSolTxResponse = {
    success: false,
    errorCode: 'INVALID_FEE',
    errorMessage: 'Invalid Solana staking fee estimate.',
};

class NoClaimableStakeError extends Error {
    constructor() {
        super('No stake is currently available to claim.');
    }
}

const getStakeAccountAvailability = (
    account: StakeStateAccount,
    epoch: bigint,
    unixTimestamp: bigint,
) => {
    const status = stakeAccountState(account, epoch);

    return status === StakeState.Deactivated
        ? { status, isClaimable: !isLockupInForce(account, epoch, unixTimestamp) }
        : { status };
};

export const getSolanaStakingData = async (
    rpc: RpcMainnet<SolanaRpcApiMainnet> | Rpc<SolanaRpcApiMainnet>,
    descriptor: string,
    epoch: number,
    stakingProvider: 'all' | 'everstake' | 'non-everstake' = 'all',
): Promise<SolanaStakingAccount[]> => {
    const stakingAccounts = await getDelegations(rpc, descriptor);
    const currentEpoch = BigInt(epoch);
    const unixTimestamp = BigInt(timestampInSec());

    return stakingAccounts
        .map(account => {
            const stakeAccount = account?.data;
            if (!stakeAccount) return;

            const { state } = stakeAccount;
            if (!isStake(state)) return;

            if (state && 'fields' in state) {
                const { fields } = state;

                const voterPubkey = fields[1]?.delegation?.voterPubkey;
                const isEverStake = EVERSTAKE_VOTER_PUBKEYS.includes(voterPubkey);
                if (stakingProvider === 'everstake' && !isEverStake) return;
                if (stakingProvider === 'non-everstake' && isEverStake) return;

                const activationEpoch = fields[1]?.delegation?.activationEpoch;

                return {
                    rentExemptReserve: fields[0]?.rentExemptReserve.toString(),
                    stake: fields[1]?.delegation?.stake.toString(),
                    ...getStakeAccountAvailability(stakeAccount, currentEpoch, unixTimestamp),
                    isEverStake,
                    voterPubkey,
                    activationEpoch:
                        activationEpoch !== undefined ? Number(activationEpoch) : undefined,
                };
            }
        })
        .filter(account => account !== undefined);
};

export const stake = async ({
    connection,
    validator,
    sender,
    lamports,
    source,
    params,
}: StakeParams<Params<Blockhash>>): Promise<StakeResponse> => {
    try {
        // Get the minimum balance for rent exemption
        const minimumRent = await connection
            .getMinimumBalanceForRentExemption(BigInt(STAKE_ACCOUNT_V2_SIZE))
            .send();

        const [
            createStakeAccountInstruction,
            initializeStakeAccountInstruction,
            stakeAccountPublicKey,
        ] = await createAccountWithSeedTx(address(sender), BigInt(lamports) + minimumRent, source);
        const delegateInstruction = getDelegateStakeInstructionWithSysvars({
            stake: stakeAccountPublicKey,
            vote: validator,
            stakeAuthority: createNoopSigner(address(sender)),
        });

        let transactionMessage = await baseTx(connection, sender, params);
        transactionMessage = appendTransactionMessageInstruction(
            createStakeAccountInstruction,
            transactionMessage,
        );
        transactionMessage = appendTransactionMessageInstruction(
            initializeStakeAccountInstruction,
            transactionMessage,
        );
        transactionMessage = appendTransactionMessageInstruction(
            delegateInstruction,
            transactionMessage,
        );

        const signedTransactionMessage =
            source === null
                ? await partiallySignTransactionMessageWithSigners(transactionMessage)
                : transactionMessage;

        const feeSummary = getFeeSummary(transactionMessage);
        const feeLamports = BigInt(feeSummary.feeLamports);
        const feeIncludingRentLamports = (feeLamports + minimumRent).toString();
        const deviceAmountLamports = (lamports + minimumRent).toString();
        const txMeta: SolanaTxMeta = {
            deviceAmountLamports,
            feeLamports: feeSummary.feeLamports,
            rentLamports: minimumRent.toString(),
            feeIncludingRentLamports,
            hasSplitInstruction: false,
            lastValidBlockHeight: Number(
                transactionMessage.lifetimeConstraint.lastValidBlockHeight,
            ),
            sourceStakeAccounts: [],
        };

        return {
            stakeTx: signedTransactionMessage,
            stakeAccount: stakeAccountPublicKey,
            txMeta,
        };
    } catch (error) {
        throw new Error(
            `Solana staking: staking failed - ${error instanceof Error ? error.message : serializeError(error)}`,
            { cause: error },
        );
    }
};

export const unstake = async ({
    connection,
    sender,
    lamports,
    source,
    params,
    voteAccounts = EVERSTAKE_VOTER_PUBKEYS,
}: UnstakeParams<Params<Blockhash>>): Promise<UnstakeResponse> => {
    try {
        const stakeAccounts = await getDelegations(connection, sender);

        const epoch = params?.epoch || (await connection.getEpochInfo().send()).epoch;
        const tm = timestampInSec();

        let totalActiveStake: bigint = 0n;
        const activeStakeAccounts = stakeAccounts.filter(acc => {
            if (acc.data.state.__kind !== 'Stake') {
                return false;
            }

            const isDelegatedToVoteAccount = voteAccounts.includes(
                acc.data.state.fields[1].delegation.voterPubkey,
            );
            const isActive =
                isDelegatedToVoteAccount &&
                !(
                    isLockupInForce(acc.data, epoch, BigInt(tm)) ||
                    stakeAccountState(acc.data, epoch) !== StakeState.Active
                );

            if (isActive) {
                totalActiveStake = totalActiveStake + acc.data.state.fields[1].delegation.stake;
            }

            return isActive;
        });

        if (totalActiveStake < lamports) throw new InsufficientActiveStakeError();

        const selection = selectSolanaUnstakeStakeAccounts(
            activeStakeAccounts.flatMap(account =>
                isStake(account.data.state)
                    ? [
                          {
                              address: account.address,
                              stake: account.data.state.fields[1].delegation.stake,
                              account,
                          },
                      ]
                    : [],
            ),
            lamports,
        );

        if (selection.status === 'invalid-split') throw new InvalidUnstakeSplitError();

        const accountsToDeactivate: Delegations = selection.deactivate.map(
            ({ account }) => account,
        );
        const accountsToSplit: [Account<StakeStateAccount, Address>, bigint][] =
            selection.split === null
                ? []
                : [[selection.split.account.account, selection.split.lamports]];
        const sourceStakeAccounts: SolanaSourceStakeAccount[] = [
            ...selection.deactivate.map(({ address: accountAddress, stake: stakeLamports }) => ({
                address: accountAddress,
                lamports: stakeLamports.toString(),
            })),
            ...(selection.split === null
                ? []
                : [
                      {
                          address: selection.split.account.address,
                          lamports: selection.split.lamports.toString(),
                      },
                  ]),
        ];
        const unstakeAmount =
            selection.deactivate.reduce(
                (sum, { stake: stakeLamports }) => sum + stakeLamports,
                0n,
            ) + (selection.split?.lamports ?? 0n);

        const senderPublicKey = address(sender);
        let transactionMessage = await baseTx(connection, sender, params);

        // Get the minimum balance for rent exemption. Send request only if split required
        const minimumRent =
            accountsToSplit.length > 0
                ? await connection
                      .getMinimumBalanceForRentExemption(BigInt(STAKE_ACCOUNT_V2_SIZE))
                      .send()
                : 0n;

        for (const acc of accountsToSplit) {
            const [splitInstructions, newStakeAccountPubkey] = await split(
                senderPublicKey,
                acc[1],
                acc[0].address,
                source,
                // Need additional value for rent
                minimumRent,
            );

            splitInstructions.forEach(
                splitInstruction =>
                    (transactionMessage = appendTransactionMessageInstruction(
                        splitInstruction,
                        transactionMessage,
                    )),
            );

            const deactivateInstruction = getDeactivateInstructionWithSysvars({
                stake: newStakeAccountPubkey,
                stakeAuthority: createNoopSigner(address(sender)),
            });

            transactionMessage = appendTransactionMessageInstruction(
                deactivateInstruction,
                transactionMessage,
            );
        }

        accountsToDeactivate.forEach(acc => {
            const deactivateInstruction = getDeactivateInstructionWithSysvars({
                stake: acc.address,
                stakeAuthority: createNoopSigner(address(sender)),
            });

            transactionMessage = appendTransactionMessageInstruction(
                deactivateInstruction,
                transactionMessage,
            );
        });

        if (transactionMessage.instructions.length === 0) {
            throw new Error('Zero instructions');
        }

        const feeSummary = getFeeSummary(transactionMessage);
        const feeLamports = BigInt(feeSummary.feeLamports);
        const feeIncludingRentLamports = (feeLamports + minimumRent).toString();
        const txMeta: SolanaTxMeta = {
            deviceAmountLamports: unstakeAmount.toString(),
            feeLamports: feeSummary.feeLamports,
            rentLamports: minimumRent.toString(),
            feeIncludingRentLamports,
            hasSplitInstruction: accountsToSplit.length > 0,
            lastValidBlockHeight: Number(
                transactionMessage.lifetimeConstraint.lastValidBlockHeight,
            ),
            sourceStakeAccounts,
        };

        return { unstakeTx: transactionMessage, unstakeAmount, txMeta };
    } catch (error) {
        throw new Error(
            `Solana staking: unstaking failed - ${error instanceof Error ? error.message : serializeError(error)}`,
            { cause: error },
        );
    }
};

export const claim = async ({
    connection,
    sender,
    params,
    voteAccounts = EVERSTAKE_VOTER_PUBKEYS,
}: ClaimParams<Params<Blockhash>>): Promise<ClaimResponse> => {
    try {
        const delegations = (await getDelegations(connection, sender)).filter(({ data }) => {
            const { state } = data;

            return isStake(state) && voteAccounts.includes(state.fields[1].delegation.voterPubkey);
        });

        const epoch = params?.epoch || (await connection.getEpochInfo().send()).epoch;
        const unixTimestamp = BigInt(timestampInSec());

        const deactivatedStakeAccounts = delegations.filter(
            ({ data }) => getStakeAccountAvailability(data, epoch, unixTimestamp).isClaimable,
        );

        if (deactivatedStakeAccounts.length === 0) throw new NoClaimableStakeError();

        let transactionMessage = await baseTx(connection, sender, params);

        let totalClaimableStake = 0n;
        let accountsForClaim = 0;
        const sourceStakeAccounts: SolanaSourceStakeAccount[] = [];
        for (const acc of deactivatedStakeAccounts) {
            // Create the withdraw instruction
            const withdrawInstruction = getWithdrawInstructionWithSysvars({
                stake: acc.address,
                recipient: address(sender),
                withdrawAuthority: createNoopSigner(address(sender)),
                args: acc.lamports,
            });

            transactionMessage = appendTransactionMessageInstruction(
                withdrawInstruction,
                transactionMessage,
            );

            totalClaimableStake += acc.lamports;
            sourceStakeAccounts.push({ address: acc.address, lamports: acc.lamports.toString() });
            accountsForClaim++;

            if (accountsForClaim === MAX_CLAIM_ACCOUNTS) {
                break;
            }
        }

        const feeSummary = getFeeSummary(transactionMessage);
        const txMeta: SolanaTxMeta = {
            deviceAmountLamports: totalClaimableStake.toString(),
            feeLamports: feeSummary.feeLamports,
            rentLamports: '0',
            feeIncludingRentLamports: feeSummary.feeLamports,
            hasSplitInstruction: false,
            lastValidBlockHeight: Number(
                transactionMessage.lifetimeConstraint.lastValidBlockHeight,
            ),
            sourceStakeAccounts,
        };

        return {
            claimTx: transactionMessage,
            totalClaimAmount: totalClaimableStake,
            txMeta,
        };
    } catch (error) {
        throw new Error(
            `Solana staking: claiming failed - ${error instanceof Error ? error.message : serializeError(error)}`,
            { cause: error },
        );
    }
};

// `stake`, `unstake` and `claim` wrap what they caught, so the cause says what went wrong.
const logPrepareError = (text: string, error: Error) => {
    const cause = error.cause ?? error;
    const code = isSolanaError(cause) ? `SolanaError ${cause.context.__code}` : undefined;

    console.error(getLoggableError(text, cause, code));
};

export const prepareStakeSolTx = async ({
    from,
    amount,
    connection,
    validator,
    estimatedFee,
    source = WALLET_SDK_SOURCE,
}: PrepareStakeSolTxParams): Promise<PrepareStakeSolTxResponse> => {
    try {
        const lamports = toLamports(amount);
        const params = getStakingParams(estimatedFee);
        if (!params) return INVALID_FEE_RESULT;

        const tx = await stake({
            connection,
            validator,
            sender: from,
            lamports: BigInt(lamports),
            source,
            params,
        });

        const { stakeTx } = tx;

        if (!isCompilableTransactionMessage(stakeTx)) {
            throw new Error('Transaction is not compilable');
        }

        const txShim = createTransactionShim(stakeTx);

        return {
            success: true,
            txShim,
            solanaTxMeta: tx.txMeta,
        };
    } catch (e) {
        logPrepareError('Preparing a Solana stake failed', e);

        return {
            success: false,
            errorCode: 'UNKNOWN',
            errorMessage: e.message,
        };
    }
};

export const prepareUnstakeSolTx = async ({
    from,
    amount,
    connection,
    estimatedFee,
    source = WALLET_SDK_SOURCE,
    voteAccounts,
}: PrepareUnstakeSolTxParams): Promise<PrepareStakeSolTxResponse> => {
    try {
        const lamports = toLamports(amount);
        const params = getStakingParams(estimatedFee);
        if (!params) return INVALID_FEE_RESULT;

        const tx = await unstake({
            connection,
            sender: from,
            lamports: BigInt(lamports),
            source,
            params,
            voteAccounts,
        });
        const txShim = createTransactionShim(tx.unstakeTx);

        return {
            success: true,
            txShim,
            solanaTxMeta: tx.txMeta,
        };
    } catch (e) {
        if (e.cause instanceof InsufficientActiveStakeError) {
            console.warn(e.message);

            return {
                success: false,
                errorCode: 'INSUFFICIENT_ACTIVE_STAKE',
                errorMessage: e.message,
            };
        }

        // The stake accounts no longer admit the requested split: the caller plans again on them.
        if (e.cause instanceof InvalidUnstakeSplitError) {
            console.warn(e.message);

            return {
                success: false,
                errorCode: 'INVALID_SPLIT',
                errorMessage: e.message,
            };
        }

        logPrepareError('Preparing a Solana unstake failed', e);

        return {
            success: false,
            errorCode: 'UNKNOWN',
            errorMessage: e.message,
        };
    }
};

export const prepareClaimSolTx = async ({
    from,
    connection,
    estimatedFee,
    voteAccounts,
}: PrepareClaimSolTxParams): Promise<PrepareStakeSolTxResponse> => {
    try {
        const params = getStakingParams(estimatedFee);
        if (!params) return INVALID_FEE_RESULT;

        const tx = await claim({
            connection,
            sender: from,
            params,
            voteAccounts,
        });
        const txShim = createTransactionShim(tx.claimTx);

        return {
            success: true,
            txShim,
            solanaTxMeta: tx.txMeta,
        };
    } catch (e) {
        if (e instanceof Error && e.cause instanceof NoClaimableStakeError) {
            return {
                success: false,
                errorCode: 'NO_CLAIMABLE_STAKE',
                errorMessage: e.cause.message,
            };
        }
        logPrepareError('Preparing a Solana claim failed', e);

        return {
            success: false,
            errorCode: 'UNKNOWN',
            errorMessage: e.message,
        };
    }
};

export const selectSolanaValidator = (symbol: SolanaNetworkSymbol): Address => {
    switch (symbol) {
        case 'dsol':
            return address(EVERSTAKE_SOLANA_DEVNET_VALIDATOR);
        case 'sol':
            return address(EVERSTAKE_SOLANA_MAINNET_VALIDATOR);
    }
};
