import { stakingAmountSchema, stakingProviderIdSchema } from '@suite-common/earn-staking-common';
import {
    mockStakingPlan,
    mockStakingPosition,
    mockStakingProductInfo,
} from '@suite-common/earn-staking-common/mocks';
import { EVERSTAKE_POOL_NAMES } from '@suite-common/wallet-config';

import { getStakingCardanoPoolDelegation } from './getStakingCardanoPoolDelegation';

const EVE7 = 'pool1n0uxgs5qfk5n9xl7qvq9jt8zuu02cntrsjnjayjlqtejyffnemj';
const EVE8 = 'pool13rt3ngkek4l876980ect869cu978d36dcyh22ts4nwuf7ncq02u';
const OTHER_POOL = 'pool1pu5jlj4q9w9jlxeu370a3c9myx47md5j5m2str0naunn2q3lkdy';

const everstake = stakingProviderIdSchema.parse('everstake');
const external = stakingProviderIdSchema.parse('external');
const staked = stakingAmountSchema.parse('5000000');

const stakeTo = (address: string) =>
    mockStakingPlan({ operation: 'stake', targets: [{ address, providerId: everstake }] });

const delegatedTo = (address: string, providerId = everstake) =>
    mockStakingPosition({ targets: [{ address, providerId, amount: staked }] });

const pools = mockStakingProductInfo({
    targets: [
        { address: EVE7, providerId: everstake, rate: 2.5, saturation: 61 },
        { address: EVE8, providerId: everstake, rate: 2.4, saturation: 12 },
    ],
});

describe('getStakingCardanoPoolDelegation', () => {
    it('names the pool of a first delegation with its saturation', () => {
        expect(
            getStakingCardanoPoolDelegation({
                plan: stakeTo(EVE8),
                position: null,
                productInfo: pools,
            }),
        ).toEqual({
            fromPool: undefined,
            toPool: EVERSTAKE_POOL_NAMES[EVE8],
            toPoolSaturation: 12,
            poolsDataAvailable: true,
            isEverstakeToEverstake: false,
        });
    });

    it('names the pool an update of the provider leaves by its id when it is not an Everstake one', () => {
        expect(
            getStakingCardanoPoolDelegation({
                plan: stakeTo(EVE7),
                position: delegatedTo(OTHER_POOL, external),
                productInfo: pools,
            }),
        ).toMatchObject({
            fromPool: OTHER_POOL,
            toPool: EVERSTAKE_POOL_NAMES[EVE7],
            isEverstakeToEverstake: false,
        });
    });

    it('flags a move between two pools of the provider', () => {
        expect(
            getStakingCardanoPoolDelegation({
                plan: stakeTo(EVE8),
                position: delegatedTo(EVE7),
                productInfo: pools,
            }),
        ).toMatchObject({ fromPool: EVERSTAKE_POOL_NAMES[EVE7], isEverstakeToEverstake: true });
    });

    it('does not flag a delegation that keeps the pool', () => {
        expect(
            getStakingCardanoPoolDelegation({
                plan: stakeTo(EVE7),
                position: delegatedTo(EVE7),
                productInfo: pools,
            })?.isEverstakeToEverstake,
        ).toBe(false);
    });

    it('says when the pools were not known at the time of the plan', () => {
        expect(
            getStakingCardanoPoolDelegation({
                plan: stakeTo(EVE7),
                position: null,
                productInfo: null,
            }),
        ).toMatchObject({ toPoolSaturation: undefined, poolsDataAvailable: false });
    });

    it('reports nothing for an operation that delegates to no pool', () => {
        expect(
            getStakingCardanoPoolDelegation({
                plan: mockStakingPlan({ operation: 'vote', targets: [] }),
                position: delegatedTo(EVE7),
                productInfo: pools,
            }),
        ).toBeUndefined();
    });
});
