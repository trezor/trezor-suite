import { stakingPositionDetailsSchema } from './stakingPositionDetails';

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
    voteDelegation: {
        kind: 'provider',
        providerId: 'everstake',
        drepId: 'drep1yt8p080ajks6zdnxd9z6a6q60p9sm9j5rl7tc63mfna8r6cnp4wr3',
    },
};

const everstakeDetails = {
    kind: 'everstake-pooled',
    instantFills: [
        { txid: '0xstake', operation: 'stake', amount: '100204158497493752' },
        { txid: '0xunstake', operation: 'unstake', amount: '500000000000000000' },
    ],
};

const tronDetails = {
    kind: 'tron-staking',
    frozen: { energy: '1000000000', bandwidth: '0' },
    delegated: { energy: '0', bandwidth: '0' },
    votingPower: '1000000000',
    unallocatedVotingPower: '0',
    rewardClaimAvailableAt: 1_800_082_800_000,
};

describe('stakingPositionDetailsSchema', () => {
    it('parses the Solana stake accounts unchanged', () => {
        expect(stakingPositionDetailsSchema.parse(solanaDetails)).toEqual(solanaDetails);
    });

    it('parses Solana details without a known epoch', () => {
        const details = { ...solanaDetails, epoch: null, stakeAccounts: [] };

        expect(stakingPositionDetailsSchema.parse(details)).toEqual(details);
    });

    it('rejects an unknown kind', () => {
        const result = stakingPositionDetailsSchema.safeParse({ ...solanaDetails, kind: 'tron' });

        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.path).toEqual(['kind']);
    });

    it('rejects an unknown stake account status', () => {
        const result = stakingPositionDetailsSchema.safeParse({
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

        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.path).toEqual(['stakeAccounts', 0, 'status']);
    });

    it('rejects a stake that is not a base-unit string', () => {
        const result = stakingPositionDetailsSchema.safeParse({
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

        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.path).toEqual(['stakeAccounts', 0, 'stake']);
    });

    it('rejects a rent reserve that is not a base-unit string', () => {
        const result = stakingPositionDetailsSchema.safeParse({
            ...solanaDetails,
            stakeAccounts: [
                { status: 'active', stake: '1', rentExemptReserve: '-1', activationEpoch: 790 },
            ],
        });

        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.path).toEqual(['stakeAccounts', 0, 'rentExemptReserve']);
    });

    it('parses the Cardano delegation unchanged', () => {
        expect(stakingPositionDetailsSchema.parse(cardanoDetails)).toEqual(cardanoDetails);
    });

    it('parses a Cardano stake key without a pool and without a DRep', () => {
        const details = { ...cardanoDetails, poolId: null, drep: null, voteDelegation: null };

        expect(stakingPositionDetailsSchema.parse(details)).toEqual(details);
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
        const result = stakingPositionDetailsSchema.safeParse({ ...cardanoDetails, poolId });

        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.path).toEqual(['poolId']);
    });

    it.each([
        { kind: 'abstain', drepId: 'drep_always_abstain' },
        { kind: 'no-confidence', drepId: 'drep_always_no_confidence' },
        { kind: 'custom', drepId: 'drep1yfpfkyjxzeqvalf6fgvj7lznrk8kcmfnvy9hyl6gr6ez6wgsqdglp' },
    ])('parses a Cardano vote delegation of kind $kind', voteDelegation => {
        const details = { ...cardanoDetails, voteDelegation };

        expect(stakingPositionDetailsSchema.parse(details)).toEqual(details);
    });

    it('rejects a Cardano vote delegation of an unknown kind', () => {
        const result = stakingPositionDetailsSchema.safeParse({
            ...cardanoDetails,
            voteDelegation: { kind: 'everstake', drepId: cardanoDetails.drep.id },
        });

        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.path).toEqual(['voteDelegation', 'kind']);
    });

    it('rejects a Cardano DRep without an id', () => {
        const result = stakingPositionDetailsSchema.safeParse({
            ...cardanoDetails,
            drep: { id: '', hasScript: false },
        });

        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.path).toEqual(['drep', 'id']);
    });

    it('rejects an unknown key on the Cardano delegation', () => {
        const result = stakingPositionDetailsSchema.safeParse({
            ...cardanoDetails,
            stakeAddress: 'stake1u9ylzsgxaa6xctf4juup682ar3juj85n8tx3hthnljg47zctvm3rc',
        });

        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.code).toBe('unrecognized_keys');
    });

    it('parses the Everstake instant fills unchanged', () => {
        expect(stakingPositionDetailsSchema.parse(everstakeDetails)).toEqual(everstakeDetails);
    });

    it('rejects an Everstake fill of an operation the pool does not fill', () => {
        const result = stakingPositionDetailsSchema.safeParse({
            ...everstakeDetails,
            instantFills: [{ txid: '0xclaim', operation: 'claim', amount: '1' }],
        });

        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.path).toEqual(['instantFills', 0, 'operation']);
    });

    it('parses the Tron staking state unchanged', () => {
        expect(stakingPositionDetailsSchema.parse(tronDetails)).toEqual(tronDetails);
    });

    it('parses Tron staking state without a claim cooldown', () => {
        const details = { ...tronDetails, rewardClaimAvailableAt: null };

        expect(stakingPositionDetailsSchema.parse(details)).toEqual(details);
    });

    it('rejects a Tron resource amount that is not a base-unit string', () => {
        const result = stakingPositionDetailsSchema.safeParse({
            ...tronDetails,
            delegated: { energy: '1.5', bandwidth: '0' },
        });

        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.path).toEqual(['delegated', 'energy']);
    });

    it('rejects an unknown key on the Tron staking state', () => {
        const result = stakingPositionDetailsSchema.safeParse({
            ...tronDetails,
            totalEnergy: 13000,
        });

        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.code).toBe('unrecognized_keys');
    });
});
