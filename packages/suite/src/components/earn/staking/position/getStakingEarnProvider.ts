import { type StakingProviderId } from '@suite-common/earn-staking-common';
import { EarnProvider } from '@suite-common/suite-types/src/staking';

// The stake modals still name their provider with the legacy enum until the write side moves onto
// the engine; a provider they cannot name has no stake flow to open.
const EARN_PROVIDER_BY_STAKING_PROVIDER: Partial<Record<string, EarnProvider>> = {
    everstake: EarnProvider.Everstake,
};

export const getStakingEarnProvider = (providerId: StakingProviderId): EarnProvider | null =>
    EARN_PROVIDER_BY_STAKING_PROVIDER[providerId] ?? null;
