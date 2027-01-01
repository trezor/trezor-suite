import { type EarnOpportunity } from './earnAssets';

const YIELD_PROVIDER_NAME = 'Morpho';

const STAKING_PROVIDER_NAMES: Record<string, string> = {
    everstake: 'Everstake',
};

/** The name of who runs the opportunity; a staking provider without a name goes by its id. */
export const getEarnOpportunityProviderName = (opportunity: EarnOpportunity): string => {
    if (opportunity.kind === 'yield') return YIELD_PROVIDER_NAME;

    const { providerId } = opportunity.descriptor;

    return STAKING_PROVIDER_NAMES[providerId] ?? providerId;
};
