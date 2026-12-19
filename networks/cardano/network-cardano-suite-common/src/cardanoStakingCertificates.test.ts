import { MessagesSchema as PROTO } from '@trezor/protobuf';

import {
    getDelegationCertificates,
    getDeregistrationCertificate,
    getVotingCertificates,
} from './cardanoStakingCertificates';

const STAKING_PATH = "m/1852'/1815'/0'/2/0";
const POOL_HEX = '9bf86442804da9329bfe0300592ce2e71eac4d6384a72e925f02f322';
const DREP_HASH = '429b12461640cefd3a4a192f7c531d8f6c6d33610b727f481eb22d39';

describe('cardano staking certificates', () => {
    it('delegates a registered stake key to the pool', () => {
        expect(getDelegationCertificates(STAKING_PATH, POOL_HEX, false)).toEqual([
            {
                type: PROTO.CardanoCertificateType.STAKE_DELEGATION,
                path: STAKING_PATH,
                pool: POOL_HEX,
            },
        ]);
    });

    it('registers the stake key before delegating it', () => {
        expect(getDelegationCertificates(STAKING_PATH, POOL_HEX, true)).toEqual([
            { type: PROTO.CardanoCertificateType.STAKE_REGISTRATION, path: STAKING_PATH },
            {
                type: PROTO.CardanoCertificateType.STAKE_DELEGATION,
                path: STAKING_PATH,
                pool: POOL_HEX,
            },
        ]);
    });

    it.each([
        [
            'a key hash',
            { type: PROTO.CardanoDRepType.KEY_HASH, hex: DREP_HASH },
            { type: PROTO.CardanoDRepType.KEY_HASH, keyHash: DREP_HASH, scriptHash: undefined },
        ],
        [
            'a script hash',
            { type: PROTO.CardanoDRepType.SCRIPT_HASH, hex: DREP_HASH },
            { type: PROTO.CardanoDRepType.SCRIPT_HASH, keyHash: undefined, scriptHash: DREP_HASH },
        ],
        [
            'abstain',
            { type: PROTO.CardanoDRepType.ABSTAIN },
            { type: PROTO.CardanoDRepType.ABSTAIN, keyHash: undefined, scriptHash: undefined },
        ],
        [
            'no confidence',
            { type: PROTO.CardanoDRepType.NO_CONFIDENCE },
            {
                type: PROTO.CardanoDRepType.NO_CONFIDENCE,
                keyHash: undefined,
                scriptHash: undefined,
            },
        ],
    ])('delegates the vote to %s', (_name, dRep, expectedDrep) => {
        expect(getVotingCertificates(STAKING_PATH, dRep)).toEqual([
            {
                type: PROTO.CardanoCertificateType.VOTE_DELEGATION,
                path: STAKING_PATH,
                dRep: expectedDrep,
            },
        ]);
    });

    it('deregisters the stake key', () => {
        expect(getDeregistrationCertificate(STAKING_PATH)).toEqual({
            type: PROTO.CardanoCertificateType.STAKE_DEREGISTRATION,
            path: STAKING_PATH,
        });
    });
});
