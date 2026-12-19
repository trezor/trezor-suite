import { stakingProviderSchema } from '@suite-common/earn-staking-common';
import {
    CARDANO_EVERSTAKE_DREP,
    CARDANO_EVERSTAKE_STAKING_POOL,
} from '@suite-common/wallet-constants';

// The DRep Everstake runs on Cardano, by its canonical CIP-129 id: the one the stake and vote flows
// delegate to, so a vote for it always names Everstake.
export const EVERSTAKE_CARDANO_DREP_ID = CARDANO_EVERSTAKE_DREP.bech32;

export const everstakeProvider = stakingProviderSchema.parse({
    id: 'everstake',
    name: 'Everstake',
    status: 'active',
    links: { website: 'https://everstake.com' },
    identities: {
        eth: ['Everstake'],
        thod: ['Everstake'],
        sol: ['9QU2QSxhb24FUX3Tu2FpczXjpK3VYrvRudywSZaM29mF'],
        dsol: ['GkqYQysEGmuL6V2AJoNnWZUz2ZBGWhzQXsJiXm2CLKAN'],
        ada: [
            'pool1sysgx87cwxnqy0pqn8g97gdhd0dmre9rw3jvpn2k7apuwa7cgkn',
            'pool1n0uxgs5qfk5n9xl7qvq9jt8zuu02cntrsjnjayjlqtejyffnemj',
            'pool13rt3ngkek4l876980ect869cu978d36dcyh22ts4nwuf7ncq02u',
            CARDANO_EVERSTAKE_STAKING_POOL.bech32,
        ],
    },
});
