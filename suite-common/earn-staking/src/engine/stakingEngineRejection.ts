export const STAKING_ENGINE_REJECTIONS = [
    'account-not-found',
    'product-not-found',
    'product-network-mismatch',
    'operation-not-available',
    'session-not-found',
    'session-active',
    'session-replaced',
    'step-not-ready',
    'step-expired',
    'step-in-flight',
    'adapter-failed',
    'cancelled',
    'invalid-custom-fee',
    'invalid-step-options',
    'device-not-selected',
    'device-disconnected',
    'device-mismatch',
    'attempt-superseded',
] as const;

export type StakingEngineRejection = (typeof STAKING_ENGINE_REJECTIONS)[number];
