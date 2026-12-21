import {
    type EverstakeInstantFill,
    type GetTransactionsParams,
    type StakingAccount,
    type StakingOperation,
    type StakingPositionActivation,
    type StakingPositionBalances,
    type StakingPositionTarget,
    type StakingPositionTransaction,
    type StakingPositionUnlock,
    type StakingProductTransactions,
    type StakingTransaction,
    isPendingStakingTransaction,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import { getFunctionSelectorFromCalldata } from '@trezor/network-ethereum/constants';
import { BigNumber, getOwnValue } from '@trezor/utils';

import { ETHEREUM_EVERSTAKE_OPERATIONS_BY_METHOD_ID } from './constants';
import { type EverstakePoolDeployment } from './deployments';
import { type EverstakePool, everstakePoolSchema } from './types';
import { everstakeProvider } from '../../../providers/everstake';
import { getStakingPositionTransactions } from '../../../utils/getStakingPositionTransactions';
import { isStakingOperationPending } from '../../../utils/isStakingOperationPending';
import {
    ZERO_STAKING_AMOUNT,
    isPositiveStakingAmount,
    toStakingAmount,
} from '../../../utils/stakingAmounts';

const DAY_MS = 24 * 60 * 60 * 1000;

export const findEverstakePoolByAccount = (account: StakingAccount): EverstakePool | undefined => {
    const pool = account.misc?.stakingPools?.find(({ name }) =>
        everstakeProvider.identities[account.symbol]?.includes(name),
    );

    const parsedPool = everstakePoolSchema.safeParse(pool);

    return parsedPool.success ? parsedPool.data : undefined;
};

const isSameAddress = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** The contracts the product's operations call: stake and unstake the pool, withdraw accounting. */
export type EverstakeContractAddresses = Pick<
    EverstakePoolDeployment,
    'poolAddress' | 'accountingAddress'
>;

const isSentTo = ({ details }: StakingTransaction, address: string): boolean =>
    details?.vout?.some(vout => vout.addresses?.some(sent => isSameAddress(sent, address))) ??
    false;

// The contract's method tells the operation, and only a call to the contract that method belongs
// to counts: a call elsewhere with the same selector, or a transfer, stakes nothing. A pending
// transaction the app records itself at the broadcast is not parsed yet, so its method is read
// from the raw calldata.
export const getEverstakeOperation = (
    transaction: StakingTransaction,
    { poolAddress, accountingAddress }: EverstakeContractAddresses,
): StakingOperation | undefined => {
    const { ethereumSpecific } = transaction;

    const methodId =
        ethereumSpecific?.parsedData?.methodId ??
        getFunctionSelectorFromCalldata(ethereumSpecific?.data) ??
        '';
    const operation = getOwnValue(
        ETHEREUM_EVERSTAKE_OPERATIONS_BY_METHOD_ID,
        methodId.toLowerCase(),
    );

    if (operation === undefined) {
        return undefined;
    }

    const contractAddress = operation === 'withdraw' ? accountingAddress : poolAddress;

    if (isSentTo(transaction, contractAddress)) {
        return operation;
    }

    return undefined;
};

type EverstakeInstantFillAddresses = {
    accountAddress: string;
    poolAddress: string;
    withdrawTreasuryAddress: string;
};

type InternalTransfer = StakingTransaction['internalTransfers'][number];

// An instant stake moves the deposit from the pool to its withdraw treasury, an instant unstake
// pays the account from the pool. A claim pays from the treasury and is no fill.
const getEverstakeInstantFillOperation = (
    { from, to }: InternalTransfer,
    { accountAddress, poolAddress, withdrawTreasuryAddress }: EverstakeInstantFillAddresses,
): EverstakeInstantFill['operation'] | null => {
    if (!isSameAddress(from, poolAddress)) return null;
    if (isSameAddress(to, withdrawTreasuryAddress)) return 'stake';
    if (isSameAddress(to, accountAddress)) return 'unstake';

    return null;
};

type GetEverstakeInstantFillsParams = EverstakeInstantFillAddresses & {
    transactions: readonly StakingTransaction[];
};

// The pool fills a stake or an unstake at once from the opposite queue when it can, which the
// internal transfers of the confirmed transaction show; one fill per transaction, as legacy read
// it.
export const getEverstakeInstantFills = ({
    transactions,
    ...addresses
}: GetEverstakeInstantFillsParams): EverstakeInstantFill[] =>
    transactions.flatMap(({ txid, type, internalTransfers }) => {
        if (type !== 'sent') return [];

        for (const transfer of internalTransfers) {
            const operation = getEverstakeInstantFillOperation(transfer, addresses);
            const amount = stakingAmountSchema.safeParse(transfer.amount);

            if (operation !== null && amount.success) {
                return [{ txid, operation, amount: amount.data }];
            }
        }

        return [];
    });

type GetEverstakeLatestTxBlockTimeByOperationParams = {
    operation: StakingOperation;
    transactions: readonly StakingTransaction[];
    addresses: EverstakeContractAddresses;
};

export const getEverstakeLatestTxBlockTimeByOperation = ({
    operation,
    transactions,
    addresses,
}: GetEverstakeLatestTxBlockTimeByOperationParams): number | null => {
    const blockTimes = transactions.flatMap(transaction => {
        if (isPendingStakingTransaction(transaction) || transaction.type === 'failed') return [];

        if (getEverstakeOperation(transaction, addresses) !== operation) return [];

        return transaction.blockTime ? [transaction.blockTime] : [];
    });

    return blockTimes.length === 0 ? null : Math.max(...blockTimes) * 1000;
};

// The pool collects a stake until it can fund a validator; only then does the stake wait in the
// validators queue, so legacy read the queue at the stake time once the pool reported it deposited.
export const isEverstakeStakeQueued = (pool: EverstakePool): boolean =>
    isPositiveStakingAmount(pool.pendingDepositedBalance) &&
    !isPositiveStakingAmount(pool.pendingBalance);

type GetPeriodEndParams = {
    startedAt: number | null;
    periodDays: number | null;
};

export const getPeriodEnd = ({ startedAt, periodDays }: GetPeriodEndParams): number | null =>
    startedAt === null || periodDays === null ? null : startedAt + periodDays * DAY_MS;

type GetEverstakePoolBalancesParams = {
    pool?: EverstakePool | undefined;
};

export const getEverstakePoolBalances = ({
    pool,
}: GetEverstakePoolBalancesParams): StakingPositionBalances => {
    if (!pool) {
        return {
            staked: ZERO_STAKING_AMOUNT,
            pending: ZERO_STAKING_AMOUNT,
            unstaking: ZERO_STAKING_AMOUNT,
            withdrawable: ZERO_STAKING_AMOUNT,
            rewards: ZERO_STAKING_AMOUNT,
        };
    }

    const isWithdrawRequestFilled =
        new BigNumber(pool.claimableAmount).gt(0) &&
        new BigNumber(pool.withdrawTotalAmount).eq(pool.claimableAmount);

    const staked = pool.autocompoundBalance;
    const rewards = pool.restakedReward;

    const unstaking = isWithdrawRequestFilled ? ZERO_STAKING_AMOUNT : pool.withdrawTotalAmount;
    const withdrawable = isWithdrawRequestFilled ? pool.claimableAmount : ZERO_STAKING_AMOUNT;

    const pending = toStakingAmount(
        new BigNumber(pool.pendingBalance).plus(pool.pendingDepositedBalance),
    );

    return { staked, pending, unstaking, withdrawable, rewards };
};

type GetPositionOperationsParams = {
    balances: StakingPositionBalances;
    pendingTransactions: readonly StakingPositionTransaction[];
};

export const getPositionOperations = ({
    balances,
    pendingTransactions,
}: GetPositionOperationsParams): StakingOperation[] => {
    const operations: StakingOperation[] = ['stake'];

    if (isPositiveStakingAmount(balances.staked) && pendingTransactions.length === 0) {
        operations.push('unstake');
    }

    if (
        isPositiveStakingAmount(balances.withdrawable) &&
        !isStakingOperationPending({ operation: 'withdraw', pendingTransactions })
    ) {
        operations.push('withdraw');
    }

    return operations;
};

type GetPositionTargetsParams = {
    pool?: EverstakePool;
    poolAddress: string;
    balances: StakingPositionBalances;
};

export const getPositionTargets = ({
    pool,
    poolAddress,
    balances,
}: GetPositionTargetsParams): StakingPositionTarget[] => {
    if (pool === undefined) {
        return [];
    }

    if (!isPositiveStakingAmount(balances.staked)) {
        return [];
    }

    const target: StakingPositionTarget = {
        address: poolAddress,
        providerId: everstakeProvider.id,
        name: pool.name,
        amount: balances.staked,
    };

    return [target];
};

type GetPositionActivationsParams = {
    balances: StakingPositionBalances;
    startedAt: number | null;
    availableAt: number | null;
};

export const getPositionActivations = ({
    balances,
    startedAt,
    availableAt,
}: GetPositionActivationsParams): StakingPositionActivation[] => {
    if (!isPositiveStakingAmount(balances.pending)) {
        return [];
    }

    const activation: StakingPositionActivation = {
        amount: balances.pending,
        startedAt,
        availableAt,
    };

    return [activation];
};

type GetPositionUnlocksParams = {
    balances: StakingPositionBalances;
    availableAt: number | null;
};

export const getPositionUnlocks = ({
    balances,
    availableAt,
}: GetPositionUnlocksParams): StakingPositionUnlock[] => {
    if (!isPositiveStakingAmount(balances.unstaking)) {
        return [];
    }

    const unlock: StakingPositionUnlock = {
        amount: balances.unstaking,
        availableAt,
    };

    return [unlock];
};

export const getEthereumEverstakePooledProductTransactions = ({
    transactions,
    ...addresses
}: GetTransactionsParams & EverstakeContractAddresses): StakingProductTransactions =>
    getStakingPositionTransactions({
        transactions,
        getOperation: transaction => getEverstakeOperation(transaction, addresses),
    });
