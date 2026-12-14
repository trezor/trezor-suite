import type { CardanoCertificate } from '@trezor/connect-common';
import { MessagesSchema as PROTO } from '@trezor/protobuf';

export const getDelegationCertificates = (
    stakingPath: string,
    poolHex: string,
    shouldRegister: boolean,
): CardanoCertificate[] => {
    const result: CardanoCertificate[] = [
        {
            type: PROTO.CardanoCertificateType.STAKE_DELEGATION,
            path: stakingPath,
            pool: poolHex,
        },
    ];

    if (shouldRegister) {
        result.unshift({
            type: PROTO.CardanoCertificateType.STAKE_REGISTRATION,
            path: stakingPath,
        });
    }

    return result;
};

export type CardanoVoteDrep = {
    hex?: string;
    type: PROTO.CardanoDRepType;
};

export const getVotingCertificates = (
    stakingPath: string,
    dRep: CardanoVoteDrep,
): CardanoCertificate[] => [
    {
        type: PROTO.CardanoCertificateType.VOTE_DELEGATION,
        path: stakingPath,
        dRep: {
            keyHash: dRep.type === PROTO.CardanoDRepType.KEY_HASH ? dRep.hex : undefined,
            scriptHash: dRep.type === PROTO.CardanoDRepType.SCRIPT_HASH ? dRep.hex : undefined,
            type: dRep.type,
        },
    },
];

export const getDeregistrationCertificate = (stakingPath: string): CardanoCertificate => ({
    type: PROTO.CardanoCertificateType.STAKE_DEREGISTRATION,
    path: stakingPath,
});
