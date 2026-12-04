import { StakingProvider } from '@suite-common/earn-staking-common';

export const curatedProvider = StakingProvider.orThrow({
    id: 'curated',
    name: 'Trezor',
    status: 'curated',
    identities: {},
});
