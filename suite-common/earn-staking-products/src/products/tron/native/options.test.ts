import {
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import { MOCK_TRON_LUGANODES_SR, MOCK_TRON_P2P_ORG_SR } from '@suite-common/wallet-types/mocks';
import { tronHexToAddress } from '@trezor/network-tron/utils';

import {
    getTronResourceChoice,
    hasUnknownTronOptions,
    parseTronVoteAllocation,
    toTronResourceOptions,
    toTronVoteOptions,
    toWholeVotes,
} from './options';

const VOTING_POWER = stakingAmountSchema.parse('1000000000');

// One whole vote for each of as many distinct representatives.
const toVoteOf = (representatives: number) =>
    Object.fromEntries(
        Array.from({ length: representatives }, (_, index) => {
            const address = tronHexToAddress(`41${String(index).padStart(40, '0')}`);

            if (address === null) throw new Error(`no address for representative ${index}`);

            return [address, '1000000'];
        }),
    );

describe('the tron options', () => {
    it('names the resource and the votes in sun', () => {
        expect(toTronResourceOptions('energy')).toEqual({ resource: 'energy' });
        expect(
            toTronVoteOptions([
                { address: MOCK_TRON_LUGANODES_SR, votes: 600 },
                { address: MOCK_TRON_P2P_ORG_SR, votes: 400 },
            ]),
        ).toEqual({
            votes: { [MOCK_TRON_LUGANODES_SR]: '600000000', [MOCK_TRON_P2P_ORG_SR]: '400000000' },
        });
    });

    it('reads the resource choice', () => {
        expect(getTronResourceChoice({})).toEqual({ kind: 'absent' });
        expect(getTronResourceChoice({ resource: 'bandwidth' })).toEqual({
            kind: 'resource',
            resource: 'bandwidth',
        });
        expect(getTronResourceChoice({ resource: 'cpu' })).toEqual({ kind: 'invalid' });
    });

    it('tells an option key the operation does not take', () => {
        expect(hasUnknownTronOptions({ resource: 'energy' }, ['resource'])).toBe(false);
        expect(hasUnknownTronOptions({ ressource: 'energy' }, ['resource'])).toBe(true);
    });

    it('counts whole votes from sun', () => {
        expect(toWholeVotes(VOTING_POWER)).toBe(1000);
        expect(toWholeVotes(stakingAmountSchema.parse('1999999'))).toBe(1);
    });
});

describe(parseTronVoteAllocation.name, () => {
    const parse = (value: unknown, votingPower = VOTING_POWER) =>
        parseTronVoteAllocation({ value: value as never, votingPower });

    it('reads the whole votes of each representative, leaving out the ones with none', () => {
        expect(
            parse({
                [MOCK_TRON_LUGANODES_SR]: '600000000',
                [MOCK_TRON_P2P_ORG_SR]: '0',
            }),
        ).toEqual([{ address: MOCK_TRON_LUGANODES_SR, votes: 600 }]);
    });

    it.each([
        ['no allocation', undefined, STAKING_PRODUCT_ERROR_CODES.votesRequired],
        [
            'an allocation that is no record',
            'votes',
            STAKING_PRODUCT_ERROR_CODES.invalidVoteAllocation,
        ],
        [
            'an amount that is no sun',
            { [MOCK_TRON_LUGANODES_SR]: '1.5' },
            STAKING_PRODUCT_ERROR_CODES.invalidVoteAllocation,
        ],
        [
            'an address that is no representative',
            { TNotAnAddress: '1000000' },
            STAKING_PRODUCT_ERROR_CODES.invalidAddress,
        ],
        [
            'a vote that is no whole TRX',
            { [MOCK_TRON_LUGANODES_SR]: '1500000' },
            STAKING_PRODUCT_ERROR_CODES.voteNotWhole,
        ],
        [
            'votes that are all zero',
            { [MOCK_TRON_LUGANODES_SR]: '0' },
            STAKING_PRODUCT_ERROR_CODES.votesRequired,
        ],
        [
            'more votes than the voting power',
            { [MOCK_TRON_LUGANODES_SR]: '600000000', [MOCK_TRON_P2P_ORG_SR]: '401000000' },
            STAKING_PRODUCT_ERROR_CODES.votesAboveVotingPower,
        ],
        [
            'more representatives than the firmware signs',
            toVoteOf(10),
            STAKING_PRODUCT_ERROR_CODES.tooManyVotes,
        ],
    ])('refuses %s', (_name, value, code) => {
        expect(() => parse(value)).toThrow(new StakingAdapterError(code));
    });

    it('allows as many representatives as the firmware signs', () => {
        expect(parse(toVoteOf(9))).toHaveLength(9);
    });

    it('allows the whole voting power', () => {
        expect(parse({ [MOCK_TRON_LUGANODES_SR]: '1000000000' })).toEqual([
            { address: MOCK_TRON_LUGANODES_SR, votes: 1000 },
        ]);
    });
});
