export type LidoEarnRowStatus = 'hidden' | 'stake' | 'unstaking' | 'claim' | 'fund-claim';

type GetLidoEarnRowStatusParams = {
    // The account holds wstETH.
    hasStake: boolean;
    // The account holds the least ETH the table offers a stake for.
    canStake: boolean;
    // The account has ETH to pay a fee with.
    hasSpendableBalance: boolean;
    hasPendingWithdrawal: boolean;
    hasClaimableWithdrawal: boolean;
};

/**
 * What the Earn row of an account offers. An account whose whole stake waits in the withdrawal
 * queue holds neither wstETH nor, possibly, any ETH, and still has to reach its withdrawals.
 */
export const getLidoEarnRowStatus = ({
    hasStake,
    canStake,
    hasSpendableBalance,
    hasPendingWithdrawal,
    hasClaimableWithdrawal,
}: GetLidoEarnRowStatusParams): LidoEarnRowStatus => {
    if (hasClaimableWithdrawal) {
        return hasSpendableBalance ? 'claim' : 'fund-claim';
    }

    if (hasStake || canStake) {
        return 'stake';
    }

    return hasPendingWithdrawal ? 'unstaking' : 'hidden';
};
