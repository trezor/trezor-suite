import type { TronResourceType } from '@trezor/network-tron-types';
import { MessagesSchema as PROTO } from '@trezor/protobuf';

export const tronResourceTypeToCode = (resourceType: TronResourceType): PROTO.TronResourceCode =>
    resourceType === 'energy' ? PROTO.TronResourceCode.ENERGY : PROTO.TronResourceCode.BANDWIDTH;

type TronResourceContractParams = {
    /** The account's address as the contracts carry it: the 0x41 prefix and the raw bytes, in hex. */
    ownerHex: string;
    /** In sun. */
    balance: number;
    resourceType: TronResourceType;
};

export const buildFreezeBalanceV2Contract = ({
    ownerHex,
    balance,
    resourceType,
}: TronResourceContractParams) =>
    ({
        type: 'FreezeBalanceV2Contract' as const,
        parameter: {
            value: {
                owner_address: ownerHex,
                balance,
                resource: tronResourceTypeToCode(resourceType),
            },
        },
    }) as const;

export type TronFreezeContract = ReturnType<typeof buildFreezeBalanceV2Contract>;

export const buildUnfreezeBalanceV2Contract = ({
    ownerHex,
    balance,
    resourceType,
}: TronResourceContractParams) =>
    ({
        type: 'UnfreezeBalanceV2Contract' as const,
        parameter: {
            value: {
                owner_address: ownerHex,
                balance,
                resource: tronResourceTypeToCode(resourceType),
            },
        },
    }) as const;

export type TronUnstakeContract = ReturnType<typeof buildUnfreezeBalanceV2Contract>;

export type TronHexVoteAllocation = {
    /** The representative's address in the same hex form as the owner's. */
    addressHex: string;
    /** In whole votes, one per frozen TRX. */
    count: number;
};

type BuildVoteWitnessContractParams = {
    ownerHex: string;
    votes: readonly TronHexVoteAllocation[];
};

export const buildVoteWitnessContract = ({ ownerHex, votes }: BuildVoteWitnessContractParams) =>
    ({
        type: 'VoteWitnessContract' as const,
        parameter: {
            value: {
                owner_address: ownerHex,
                votes: votes.map(({ addressHex, count }) => ({ address: addressHex, count })),
            },
        },
    }) as const;

export type TronVoteContract = ReturnType<typeof buildVoteWitnessContract>;

type TronOwnerContractParams = { ownerHex: string };

export const buildWithdrawExpireUnfreezeContract = ({ ownerHex }: TronOwnerContractParams) =>
    ({
        type: 'WithdrawExpireUnfreezeContract' as const,
        parameter: {
            value: {
                owner_address: ownerHex,
            },
        },
    }) as const;

export type TronWithdrawContract = ReturnType<typeof buildWithdrawExpireUnfreezeContract>;

export const buildWithdrawBalanceContract = ({ ownerHex }: TronOwnerContractParams) =>
    ({
        type: 'WithdrawBalanceContract' as const,
        parameter: {
            value: {
                owner_address: ownerHex,
            },
        },
    }) as const;

export type TronClaimContract = ReturnType<typeof buildWithdrawBalanceContract>;

export type TronStakingContract =
    | TronFreezeContract
    | TronUnstakeContract
    | TronVoteContract
    | TronWithdrawContract
    | TronClaimContract;
