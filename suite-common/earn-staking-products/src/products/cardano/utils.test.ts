import type { StakingAccount, StakingTransaction } from '@suite-common/earn-staking-common';
import {
    mockStakingAccount,
    mockStakingTransaction,
} from '@suite-common/earn-staking-common/mocks';
import {
    MOCK_CARDANO_EVERSTAKE_DREP_ID,
    MOCK_CARDANO_EVERSTAKE_POOL,
    mockCardanoStakingAccount,
} from '@suite-common/wallet-types/mocks';
import {
    CARDANO_ALWAYS_ABSTAIN_DREP_ID,
    CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID,
} from '@trezor/network-cardano-suite-common';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { MessagesSchema as PROTO } from '@trezor/protobuf';

import { CARDANO_EVERSTAKE_DEFAULT_POOL_ID } from './constants';
import {
    getCardanoStakingOperation,
    getCardanoVoteDelegation,
    getCardanoVoteDrep,
    getParsedCardanoStakingInfo,
    selectCardanoDelegationPool,
} from './utils';
import { everstakeProvider } from '../../providers/everstake';

// The Everstake DRep in the CIP-105 spelling, which the backend may still report.
const EVERSTAKE_DREP_CIP105 = 'drep1ectemlv45xsnvenfgkhwsxncfvxev4qllj7x5w6vlfc7kmd9zcs';
const OTHER_DREP_CIP105 = 'drep1g2d3y3skgr806wj2ryhhc5ca3akx6vmppde87jq7kgknjmv589e';
const OTHER_DREP_CIP129 = 'drep1yfpfkyjxzeqvalf6fgvj7lznrk8kcmfnvy9hyl6gr6ez6wgsqdglp';
const OTHER_DREP_CIP129_SCRIPT = 'drep1ydpfkyjxzeqvalf6fgvj7lznrk8kcmfnvy9hyl6gr6ez6wgsjaelx';

type CardanoStakingInfo = NonNullable<NonNullable<StakingAccount['misc']>['staking']>;

const mockCardanoAccount = (
    staking: Partial<CardanoStakingInfo>,
    availableBalance = '1000000000',
) =>
    mockStakingAccount({
        symbol: asNetworkSymbol('ada'),
        availableBalance,
        misc: {
            staking: {
                address: 'stake1u9ylzsgxaa6xctf4juup682ar3juj85n8tx3hthnljg47zctvm3rc',
                isActive: true,
                rewards: '0',
                poolId: MOCK_CARDANO_EVERSTAKE_POOL,
                drep: null,
                ...staking,
            },
        },
    });

const drep = (drepId: string, hasScript = false) => ({
    drep_id: drepId,
    hex: '',
    amount: '0',
    active: true,
    active_epoch: null,
    has_script: hasScript,
});

describe('utils', () => {
    describe('getCardanoVoteDelegation', () => {
        it('reads no vote delegation without a DRep', () => {
            expect(getCardanoVoteDelegation(null)).toBeNull();
        });

        it.each([
            ['abstain', 'drep_always_abstain', { kind: 'abstain', drepId: 'drep_always_abstain' }],
            [
                'no confidence',
                'drep_always_no_confidence',
                { kind: 'no-confidence', drepId: 'drep_always_no_confidence' },
            ],
            [
                'the Everstake DRep',
                MOCK_CARDANO_EVERSTAKE_DREP_ID,
                {
                    kind: 'provider',
                    providerId: 'everstake',
                    drepId: MOCK_CARDANO_EVERSTAKE_DREP_ID,
                },
            ],
            [
                'the Everstake DRep in the legacy spelling',
                EVERSTAKE_DREP_CIP105,
                {
                    kind: 'provider',
                    providerId: 'everstake',
                    drepId: MOCK_CARDANO_EVERSTAKE_DREP_ID,
                },
            ],
            ['another DRep', OTHER_DREP_CIP129, { kind: 'custom', drepId: OTHER_DREP_CIP129 }],
            [
                'another DRep in the legacy spelling',
                OTHER_DREP_CIP105,
                { kind: 'custom', drepId: OTHER_DREP_CIP129 },
            ],
        ])('reads a vote delegation to %s', (_, id, voteDelegation) => {
            expect(getCardanoVoteDelegation({ id, hasScript: false })).toEqual(voteDelegation);
        });

        // A hostile backend could send a key of Object.prototype, which the store would freeze.
        it('names no provider for a DRep id of Object.prototype', () => {
            expect(getCardanoVoteDelegation({ id: '__proto__', hasScript: false })).toEqual({
                kind: 'custom',
                drepId: '__proto__',
            });
        });

        it('tells a script DRep apart by the backend flag', () => {
            expect(getCardanoVoteDelegation({ id: OTHER_DREP_CIP105, hasScript: true })).toEqual({
                kind: 'custom',
                drepId: OTHER_DREP_CIP129_SCRIPT,
            });
        });
    });

    describe('getCardanoStakingOperation', () => {
        it('reads the operation of a transaction this account sent', () => {
            const transaction = mockStakingTransaction({
                cardanoSpecific: { subtype: 'stake_delegation' },
            });

            expect(getCardanoStakingOperation(transaction)).toBe('stake');
        });

        // So the staking history lists no payment that delegates its sender's stake key.
        it("reads no operation from a received transaction, whose certificates are its sender's", () => {
            const transaction = mockStakingTransaction({
                type: 'recv',
                cardanoSpecific: { subtype: 'stake_delegation' },
            });

            expect(getCardanoStakingOperation(transaction)).toBeUndefined();
        });

        it('reads no operation for a subtype of Object.prototype', () => {
            const transaction = mockStakingTransaction({
                // The backend's data is not checked against the subtypes it should send.
                cardanoSpecific: {
                    subtype: '__proto__',
                } as unknown as StakingTransaction['cardanoSpecific'],
            });

            expect(getCardanoStakingOperation(transaction)).toBeUndefined();
        });
    });

    describe('getParsedCardanoStakingInfo', () => {
        it('reads the pool, the rewards and the DRep of a registered stake key', () => {
            expect(
                getParsedCardanoStakingInfo({ account: mockCardanoStakingAccount('everstake') }),
            ).toEqual({
                availableBalance: '1000000000',
                stakeAddress: 'stake1u9ylzsgxaa6xctf4juup682ar3juj85n8tx3hthnljg47zctvm3rc',
                poolId: MOCK_CARDANO_EVERSTAKE_POOL,
                rewards: '5250000',
                drep: { id: MOCK_CARDANO_EVERSTAKE_DREP_ID, hasScript: false },
            });
        });

        it('reads an empty stake address as none', () => {
            expect(
                getParsedCardanoStakingInfo({ account: mockCardanoAccount({ address: '' }) })
                    ?.stakeAddress,
            ).toBeNull();
        });

        it('reads nothing from a stake key that is not registered', () => {
            expect(
                getParsedCardanoStakingInfo({ account: mockCardanoStakingAccount('notDelegated') }),
            ).toBeNull();
        });

        it('reads nothing from an account without staking info', () => {
            expect(
                getParsedCardanoStakingInfo({
                    account: mockStakingAccount({ symbol: asNetworkSymbol('ada') }),
                }),
            ).toBeNull();
        });

        it('reads an empty pool id as no pool', () => {
            expect(
                getParsedCardanoStakingInfo({ account: mockCardanoAccount({ poolId: '' }) })
                    ?.poolId,
            ).toBeNull();
        });

        it('reads an upper-case pool id in lower case', () => {
            expect(
                getParsedCardanoStakingInfo({
                    account: mockCardanoAccount({
                        poolId: MOCK_CARDANO_EVERSTAKE_POOL.toUpperCase(),
                    }),
                })?.poolId,
            ).toBe(MOCK_CARDANO_EVERSTAKE_POOL);
        });

        it('reads nothing from a stake key delegated to a malformed pool id', () => {
            expect(
                getParsedCardanoStakingInfo({
                    account: mockCardanoAccount({ poolId: 'not-a-pool' }),
                }),
            ).toBeNull();
        });

        it('reads a DRep without an id as no DRep', () => {
            expect(
                getParsedCardanoStakingInfo({ account: mockCardanoAccount({ drep: drep('') }) })
                    ?.drep,
            ).toBeNull();
        });

        it('keeps the script flag of the DRep', () => {
            expect(
                getParsedCardanoStakingInfo({
                    account: mockCardanoAccount({
                        drep: drep(MOCK_CARDANO_EVERSTAKE_DREP_ID, true),
                    }),
                })?.drep,
            ).toEqual({ id: MOCK_CARDANO_EVERSTAKE_DREP_ID, hasScript: true });
        });

        it('reads nothing from a stake key with malformed rewards', () => {
            expect(
                getParsedCardanoStakingInfo({ account: mockCardanoAccount({ rewards: '1.5' }) }),
            ).toBeNull();
        });

        it.each(['', '-1', 'abc', 'NaN', '1000000000.5'])(
            'reads nothing from an account with the available balance %p',
            availableBalance => {
                expect(
                    getParsedCardanoStakingInfo({
                        account: mockCardanoAccount({}, availableBalance),
                    }),
                ).toBeNull();
            },
        );
    });

    describe('getCardanoVoteDrep', () => {
        it.each([
            [CARDANO_ALWAYS_ABSTAIN_DREP_ID, { type: PROTO.CardanoDRepType.ABSTAIN }],
            [CARDANO_ALWAYS_NO_CONFIDENCE_DREP_ID, { type: PROTO.CardanoDRepType.NO_CONFIDENCE }],
            [
                OTHER_DREP_CIP129,
                {
                    type: PROTO.CardanoDRepType.KEY_HASH,
                    hex: '429b12461640cefd3a4a192f7c531d8f6c6d33610b727f481eb22d39',
                },
            ],
            [
                OTHER_DREP_CIP129_SCRIPT,
                {
                    type: PROTO.CardanoDRepType.SCRIPT_HASH,
                    hex: '429b12461640cefd3a4a192f7c531d8f6c6d33610b727f481eb22d39',
                },
            ],
        ])('maps %s to the DRep of its certificate', (drepId, voteDrep) => {
            expect(getCardanoVoteDrep(drepId)).toEqual(voteDrep);
        });

        it('maps an id it cannot decode to nothing', () => {
            expect(getCardanoVoteDrep('not-a-drep')).toBeNull();
        });
    });

    describe('selectCardanoDelegationPool', () => {
        const poolIds = [MOCK_CARDANO_EVERSTAKE_POOL, CARDANO_EVERSTAKE_DEFAULT_POOL_ID];
        const target = (address: string, saturation: number | null) => ({
            address,
            providerId: everstakeProvider.id,
            rate: 2.4,
            saturation,
        });

        it('keeps a key on the pool of the product it is already on', () => {
            expect(
                selectCardanoDelegationPool({
                    currentPoolId: CARDANO_EVERSTAKE_DEFAULT_POOL_ID,
                    poolIds,
                    defaultPoolId: CARDANO_EVERSTAKE_DEFAULT_POOL_ID,
                    targets: [target(MOCK_CARDANO_EVERSTAKE_POOL, 10)],
                }),
            ).toBe(CARDANO_EVERSTAKE_DEFAULT_POOL_ID);
        });

        it('moves a key from an outside pool to the least saturated rated pool', () => {
            expect(
                selectCardanoDelegationPool({
                    currentPoolId: 'pool1foreignforeignforeignforeignforeignforeignfore',
                    poolIds,
                    defaultPoolId: CARDANO_EVERSTAKE_DEFAULT_POOL_ID,
                    targets: [
                        target(CARDANO_EVERSTAKE_DEFAULT_POOL_ID, 80),
                        target(MOCK_CARDANO_EVERSTAKE_POOL, 40),
                    ],
                }),
            ).toBe(MOCK_CARDANO_EVERSTAKE_POOL);
        });

        it('passes over a target without a saturation and one outside the product', () => {
            expect(
                selectCardanoDelegationPool({
                    currentPoolId: null,
                    poolIds,
                    defaultPoolId: CARDANO_EVERSTAKE_DEFAULT_POOL_ID,
                    targets: [
                        target(MOCK_CARDANO_EVERSTAKE_POOL, null),
                        target('pool1foreignforeignforeignforeignforeignforeignfore', 1),
                        target(CARDANO_EVERSTAKE_DEFAULT_POOL_ID, 80),
                    ],
                }),
            ).toBe(CARDANO_EVERSTAKE_DEFAULT_POOL_ID);
        });

        it('falls back to the default pool without a rated target', () => {
            expect(
                selectCardanoDelegationPool({
                    currentPoolId: null,
                    poolIds,
                    defaultPoolId: CARDANO_EVERSTAKE_DEFAULT_POOL_ID,
                    targets: [],
                }),
            ).toBe(CARDANO_EVERSTAKE_DEFAULT_POOL_ID);
        });
    });
});
