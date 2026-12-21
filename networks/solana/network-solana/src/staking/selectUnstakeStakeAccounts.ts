import { MAX_DEACTIVATE_ACCOUNTS_WITH_SPLIT, MIN_STAKE_DELEGATION } from '../constants';

/** An active stake account an unstake may draw on; equal stakes are ordered by address where it is known. */
export type SolanaUnstakeCandidate = {
    stake: bigint;
    address?: string;
};

export type SolanaUnstakeSplit<T> = {
    account: T;
    lamports: bigint;
};

export type SolanaUnstakeSelection<T> =
    | { status: 'selected'; deactivate: readonly T[]; split: SolanaUnstakeSplit<T> | null }
    | { status: 'invalid-split' };

const compareAddresses = (a: SolanaUnstakeCandidate, b: SolanaUnstakeCandidate): number => {
    if (a.address === undefined || b.address === undefined || a.address === b.address) return 0;

    return a.address < b.address ? -1 : 1;
};

/**
 * Which stake accounts an unstake deactivates whole, and which one it splits for the remainder.
 * The smallest accounts go first below the per-transaction cap and the largest first at it, equal
 * stakes by address rather than as the RPC listed them, so the same chain state selects the same
 * accounts at compose and again at signing. A split must leave both parts at the minimum
 * delegation; one that cannot is refused, never rounded up to more than the user asked.
 */
export const selectSolanaUnstakeStakeAccounts = <T extends SolanaUnstakeCandidate>(
    accounts: readonly T[],
    lamports: bigint,
): SolanaUnstakeSelection<T> => {
    const sorted = accounts.toSorted((a, b) => {
        const byStake =
            accounts.length < MAX_DEACTIVATE_ACCOUNTS_WITH_SPLIT
                ? Number(a.stake - b.stake)
                : Number(b.stake - a.stake);

        return byStake !== 0 ? byStake : compareAddresses(a, b);
    });

    const deactivate: T[] = [];
    let remaining = lamports;

    for (const account of sorted) {
        if (remaining <= 0n) break;

        if (account.stake <= remaining) {
            deactivate.push(account);
            remaining -= account.stake;

            if (deactivate.length === MAX_DEACTIVATE_ACCOUNTS_WITH_SPLIT) break;
            continue;
        }

        if (remaining < MIN_STAKE_DELEGATION || account.stake - remaining < MIN_STAKE_DELEGATION) {
            return { status: 'invalid-split' };
        }

        return { status: 'selected', deactivate, split: { account, lamports: remaining } };
    }

    return { status: 'selected', deactivate, split: null };
};
