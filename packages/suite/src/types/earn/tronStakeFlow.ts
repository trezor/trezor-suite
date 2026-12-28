export const TRON_FLOW_STEPS = {
    stake: ['freeze', 'vote', 'complete'],
    vote: ['vote', 'complete'],
    unstake: ['unstake', 'complete'],
    withdraw: ['withdraw', 'complete'],
    claim: ['claim', 'complete'],
} as const;

export type TronFlow = keyof typeof TRON_FLOW_STEPS;

export type TronStakeStepId = (typeof TRON_FLOW_STEPS)[TronFlow][number];
