import { assertErr, ok, typeErrorToIssues } from '@evolu/common';

import { StakingPositionDetails } from './stakingPositionDetails';

const solanaDetails = {
    kind: 'solana-stake-accounts',
    epoch: 800,
    stakeAccounts: [
        {
            status: 'active',
            stake: '4000000000',
            rentExemptReserve: '2282880',
            activationEpoch: 790,
        },
        {
            status: 'inactive',
            stake: '300000000',
            rentExemptReserve: '2282880',
            activationEpoch: null,
        },
    ],
};

const cardanoDetails = {
    kind: 'cardano-delegation',
    poolId: 'pool1xflehvzad4wr6rrvf6eea65jst5af0r4k0rh4xvmnqgvkzt3xjt',
    drep: { id: 'drep1yt8p080ajks6zdnxd9z6a6q60p9sm9j5rl7tc63mfna8r6cnp4wr3', hasScript: false },
};

const tronDetails = {
    kind: 'tron-staking',
    frozen: { energy: '1000000000', bandwidth: '0' },
    delegated: { energy: '0', bandwidth: '0' },
    votingPower: '1000000000',
    unallocatedVotingPower: '0',
    rewardClaimAvailableAt: 1_800_082_800_000,
};

describe('StakingPositionDetails', () => {
    it('parses the Solana stake accounts unchanged', () => {
        expect(StakingPositionDetails.fromUnknown(solanaDetails)).toEqual(ok(solanaDetails));
    });

    it('parses Solana details without a known epoch', () => {
        const details = { ...solanaDetails, epoch: null, stakeAccounts: [] };

        expect(StakingPositionDetails.fromUnknown(details)).toEqual(ok(details));
    });

    it('rejects an unknown kind', () => {
        const result = StakingPositionDetails.fromUnknown({ ...solanaDetails, kind: 'tron' });

        assertErr(result);
        expect(typeErrorToIssues(StakingPositionDetails, result.error)[0].path).toEqual(['kind']);
    });

    it('rejects an unknown stake account status', () => {
        const result = StakingPositionDetails.fromUnknown({
            ...solanaDetails,
            stakeAccounts: [
                {
                    status: 'cooling',
                    stake: '1',
                    rentExemptReserve: '2282880',
                    activationEpoch: 790,
                },
            ],
        });

        assertErr(result);
        expect(typeErrorToIssues(StakingPositionDetails, result.error)[0].path).toEqual(['stakeAccounts', 0, 'status']);
    });

    it('rejects a stake that is not a base-unit string', () => {
        const result = StakingPositionDetails.fromUnknown({
            ...solanaDetails,
            stakeAccounts: [
                {
                    status: 'active',
                    stake: '1.5',
                    rentExemptReserve: '2282880',
                    activationEpoch: 790,
                },
            ],
        });

        assertErr(result);
        expect(typeErrorToIssues(StakingPositionDetails, result.error)[0].path).toEqual(['stakeAccounts', 0, 'stake']);
    });

    it('rejects a rent reserve that is not a base-unit string', () => {
        const result = StakingPositionDetails.fromUnknown({
            ...solanaDetails,
            stakeAccounts: [
                { status: 'active', stake: '1', rentExemptReserve: '-1', activationEpoch: 790 },
            ],
        });

        assertErr(result);
        expect(typeErrorToIssues(StakingPositionDetails, result.error)[0].path).toEqual(['stakeAccounts', 0, 'rentExemptReserve']);
    });

    it('parses the Cardano delegation unchanged', () => {
        expect(StakingPositionDetails.fromUnknown(cardanoDetails)).toEqual(ok(cardanoDetails));
    });

    it('parses a Cardano stake key without a pool and without a DRep', () => {
        const details = { ...cardanoDetails, poolId: null, drep: null };

        expect(StakingPositionDetails.fromUnknown(details)).toEqual(ok(details));
    });

    it.each([
        { name: 'an upper-case bech32 pool id', poolId: cardanoDetails.poolId.toUpperCase() },
        {
            name: 'a stake address',
            poolId: 'stake1u9ylzsgxaa6xctf4juup682ar3juj85n8tx3hthnljg47zctvm3rc',
        },
        {
            name: 'a pool id with a character outside bech32',
            poolId: 'pool1bxflehvzad4wr6rrvf6eea65j',
        },
    ])('rejects $name', ({ poolId }) => {
        const result = StakingPositionDetails.fromUnknown({ ...cardanoDetails, poolId });

        assertErr(result);
        expect(typeErrorToIssues(StakingPositionDetails, result.error)[0].path).toEqual(['poolId']);
    });

    it('rejects a Cardano DRep without an id', () => {
        const result = StakingPositionDetails.fromUnknown({
            ...cardanoDetails,
            drep: { id: '', hasScript: false },
        });

        assertErr(result);
        expect(typeErrorToIssues(StakingPositionDetails, result.error)[0].path).toEqual(['drep', 'id']);
    });

    it('rejects an unknown key on the Cardano delegation', () => {
        const result = StakingPositionDetails.fromUnknown({
            ...cardanoDetails,
            stakeAddress: 'stake1u9ylzsgxaa6xctf4juup682ar3juj85n8tx3hthnljg47zctvm3rc',
        });

        assertErr(result);
        expect(typeErrorToIssues(StakingPositionDetails, result.error)[0].message).toContain('is not allowed');
    });

    it('parses the Tron staking state unchanged', () => {
        expect(StakingPositionDetails.fromUnknown(tronDetails)).toEqual(ok(tronDetails));
    });

    it('parses Tron staking state without a claim cooldown', () => {
        const details = { ...tronDetails, rewardClaimAvailableAt: null };

        expect(StakingPositionDetails.fromUnknown(details)).toEqual(ok(details));
    });

    it('rejects a Tron resource amount that is not a base-unit string', () => {
        const result = StakingPositionDetails.fromUnknown({
            ...tronDetails,
            delegated: { energy: '1.5', bandwidth: '0' },
        });

        assertErr(result);
        expect(typeErrorToIssues(StakingPositionDetails, result.error)[0].path).toEqual(['delegated', 'energy']);
    });

    it('rejects an unknown key on the Tron staking state', () => {
        const result = StakingPositionDetails.fromUnknown({
            ...tronDetails,
            totalEnergy: 13000,
        });

        assertErr(result);
        expect(typeErrorToIssues(StakingPositionDetails, result.error)[0].message).toContain('is not allowed');
    });
});
