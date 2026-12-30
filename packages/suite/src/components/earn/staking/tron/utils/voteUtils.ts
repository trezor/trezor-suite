import { type TrxStats } from '@suite-common/earn-staking-api';
import { TRON_MAX_VOTED_REPRESENTATIVES } from '@suite-common/earn-staking-common';
import { type Account } from '@suite-common/wallet-types';
import { getTronStakingInfo } from '@suite-common/wallet-utils';
import { BigNumber } from '@trezor/utils';

export type TronVoteAllocation = {
    address: string;
    count: number;
};

export type TronVoteFormAllocation = {
    address: string;
    votes: string;
};

const toWholeVotes = (votingPower: string): number =>
    new BigNumber(votingPower).integerValue(BigNumber.ROUND_FLOOR).toNumber();

export const getTotalVotes = (account: Account): number =>
    toWholeVotes(getTronStakingInfo(account)?.totalVotingPower ?? '0');

export const getCurrentVoteAllocations = (account: Account): TronVoteAllocation[] =>
    (getTronStakingInfo(account)?.votes ?? [])
        .map(({ address, voteCount }) => ({ address, count: toWholeVotes(voteCount) }))
        .filter(({ count }) => count > 0);

export const getAllocatedVotesTotal = (allocations: TronVoteAllocation[]): number =>
    allocations.reduce((total, { count }) => total + count, 0);

export const hasTooManyRepresentatives = (allocations: TronVoteAllocation[]): boolean =>
    allocations.filter(({ count }) => count > 0).length > TRON_MAX_VOTED_REPRESENTATIVES;

type SplitVotesEvenlyParams = {
    votes: number;
    shares: number;
};

export const splitVotesEvenly = ({ votes, shares }: SplitVotesEvenlyParams): number[] => {
    if (shares <= 0) {
        return [];
    }

    const baseShare = Math.floor(votes / shares);
    const remainder = votes - baseShare * shares;

    return Array.from({ length: shares }, (_, index) =>
        index < remainder ? baseShare + 1 : baseShare,
    );
};

export const parseVoteCount = (value: string): number | null => {
    const trimmedValue = value.trim();

    return /^\d+$/.test(trimmedValue) ? Number(trimmedValue) : null;
};

export const parseVoteAllocations = (allocations: TronVoteFormAllocation[]): TronVoteAllocation[] =>
    allocations.flatMap(({ address, votes }) => {
        const count = parseVoteCount(votes);

        return address && count !== null ? [{ address, count }] : [];
    });

type GetRemainingVotesParams = {
    totalVotes: number;
    allocations: TronVoteFormAllocation[];
};

export const getRemainingVotes = ({ totalVotes, allocations }: GetRemainingVotesParams): number =>
    totalVotes - getAllocatedVotesTotal(parseVoteAllocations(allocations));

export const getRepresentativeName = (
    address: string,
    representatives: TrxStats | undefined,
): string | undefined =>
    representatives?.find(representative => representative.address === address)?.name;

export const getVotingDelegationAnalyticsValue = (
    allocations: TronVoteAllocation[],
    representatives: TrxStats | undefined,
): string =>
    allocations
        .filter(({ count }) => count > 0)
        .map(({ address }) =>
            getRepresentativeName(address, representatives) === undefined ? 'custom' : address,
        )
        .join(',');

export const getRepresentativeApr = (
    address: string,
    representatives: TrxStats | undefined,
): number | undefined =>
    representatives?.find(representative => representative.address === address)?.apr;

type ApplyRepresentativeSelectionParams = {
    allocations: TronVoteFormAllocation[];
    shownAddresses: string[];
    selectedAddresses: string[];
    totalVotes: number;
};

export const applyRepresentativeSelection = ({
    allocations,
    shownAddresses,
    selectedAddresses,
    totalVotes,
}: ApplyRepresentativeSelectionParams): TronVoteFormAllocation[] => {
    const removedAddresses = shownAddresses.filter(address => !selectedAddresses.includes(address));
    const keptAllocations = allocations.filter(
        ({ address }) => !removedAddresses.includes(address),
    );
    const addedAddresses = selectedAddresses.filter(
        address => !keptAllocations.some(allocation => allocation.address === address),
    );
    const votesToSplit = Math.max(
        getRemainingVotes({ totalVotes, allocations: keptAllocations }),
        0,
    );
    const addedShares = splitVotesEvenly({ votes: votesToSplit, shares: addedAddresses.length });

    return [
        ...keptAllocations,
        ...addedAddresses.map((address, index) => ({
            address,
            votes: String(addedShares[index] ?? 0),
        })),
    ];
};

type ApplyVoteReassignmentParams = {
    allocations: TronVoteFormAllocation[];
    reassignedAllocations: TronVoteFormAllocation[];
};

export const applyVoteReassignment = ({
    allocations,
    reassignedAllocations,
}: ApplyVoteReassignmentParams): TronVoteFormAllocation[] =>
    allocations.map(
        allocation =>
            reassignedAllocations.find(({ address }) => address === allocation.address) ??
            allocation,
    );
