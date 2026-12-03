import { stakingProviderSchema } from '@suite-common/earn-staking-common';

export const curatedProvider = stakingProviderSchema.parse({
    id: 'curated',
    status: 'curated',
    identities: {},
});
