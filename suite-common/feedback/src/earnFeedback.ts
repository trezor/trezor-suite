export type StakingFeedbackContext = {
    feature: 'staking';
    productId?: string;
    vaultId?: never;
    networkSymbol?: never;
    tokenSymbols?: never;
};

export type YieldFeedbackContext = {
    feature: 'yield';
    productId?: never;
    vaultId?: string;
    networkSymbol?: string;
    tokenSymbols?: string[];
};

export type EarnFeedbackContext = StakingFeedbackContext | YieldFeedbackContext;

type YieldClaimFeedbackReward = {
    token: { symbol: string; networkSymbol: string };
};

export const getYieldClaimFeedbackContext = (
    rewards: readonly YieldClaimFeedbackReward[],
    networkSymbol?: string | null,
): YieldFeedbackContext => ({
    feature: 'yield',
    networkSymbol: networkSymbol ?? rewards[0]?.token.networkSymbol,
    tokenSymbols: rewards.length
        ? [...new Set(rewards.map(({ token }) => token.symbol))].sort()
        : undefined,
});
