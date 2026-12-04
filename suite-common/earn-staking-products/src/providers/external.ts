import { StakingProvider } from '@suite-common/earn-staking-common';

export const externalProvider = StakingProvider.orThrow({
    id: 'external',
    name: 'External',
    status: 'external',
    identities: {},
});
