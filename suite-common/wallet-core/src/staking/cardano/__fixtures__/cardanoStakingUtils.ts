import { bech32 } from '@scure/base';

import { type AdaPools } from '@suite-common/earn-staking-api';
import { EVERSTAKE_POOLS, FIVE_BINARIES_POOLS } from '@suite-common/wallet-config';
import {
    CARDANO_EVERSTAKE_DREP,
    CARDANO_EVERSTAKE_STAKING_POOL,
} from '@suite-common/wallet-constants';

// Real Everstake pools; saturations mirror the live endpoint values of 2026-08-01.
const [eve6, eve7, eve8] = EVERSTAKE_POOLS as [string, string, string];
const EVE6_SATURATION = 80.77;
const EVE7_SATURATION = 76.42;
const EVE8_SATURATION = 62.64;

// A decodable pool id that is intentionally NOT in EVERSTAKE_POOLS.
const apiOnlyPool = bech32.encode('pool', bech32.toWords(new Uint8Array(28).fill(7)));

const pool = (id: string, saturation: number): AdaPools['pools'][number] => ({
    id,
    saturation,
    apy: 2.5,
});

const livePools = [
    pool(eve6, EVE6_SATURATION),
    pool(eve7, EVE7_SATURATION),
    pool(eve8, EVE8_SATURATION),
];

export const selectBestCardanoPool = [
    {
        description: 'no pool data (endpoint down) falls back to the hardcoded pool',
        pools: undefined,
        result: CARDANO_EVERSTAKE_STAKING_POOL.bech32,
    },
    {
        description: 'empty pool list falls back to the hardcoded pool',
        pools: [],
        result: CARDANO_EVERSTAKE_STAKING_POOL.bech32,
    },
    {
        description: 'least saturated pool is picked (live situation: EVE8)',
        pools: livePools,
        result: eve8,
    },
    {
        description: 'does not rely on the API ordering',
        pools: [
            pool(eve8, EVE8_SATURATION),
            pool(eve6, EVE6_SATURATION),
            pool(eve7, EVE7_SATURATION),
        ],
        result: eve8,
    },
    {
        description: 'all pools nearly full still yield the least saturated one',
        pools: [pool(eve6, 100), pool(eve7, 97.3), pool(eve8, 98.1)],
        result: eve7,
    },
    {
        description: 'single pool is picked',
        pools: [pool(eve6, EVE6_SATURATION)],
        result: eve6,
    },
];

export const selectBestCardanoPoolWithCurrentPool = [
    ...EVERSTAKE_POOLS.map((everstakePoolId, index) => ({
        description: `hardcoded Everstake pool [${index}] is kept even without any pool data`,
        pools: undefined,
        currentPoolId: everstakePoolId,
        result: everstakePoolId,
    })),
    {
        description: 'pool listed only by the endpoint is kept',
        pools: [pool(apiOnlyPool, 95.2), pool(eve8, EVE8_SATURATION)],
        currentPoolId: apiOnlyPool,
        result: apiOnlyPool,
    },
    {
        description: 'foreign pool is moved to the least saturated Everstake pool',
        pools: livePools,
        currentPoolId: 'pool1foreignforeignforeignforeignforeignforeignfore',
        result: eve8,
    },
    {
        description: 'foreign pool without pool data is moved to the hardcoded pool',
        pools: [],
        currentPoolId: 'pool1foreignforeignforeignforeignforeignforeignfore',
        result: CARDANO_EVERSTAKE_STAKING_POOL.bech32,
    },
    {
        description: 'account without delegation gets the least saturated pool',
        pools: livePools,
        currentPoolId: null,
        result: eve8,
    },
];

const cardanoAccount = (poolId?: string) => ({
    networkType: 'cardano',
    misc: { staking: { poolId } },
});

const [everstakePool] = EVERSTAKE_POOLS as [string];
const [fiveBinariesPool] = FIVE_BINARIES_POOLS as [string];
const foreignPool = 'pool1foreignforeignforeignforeignforeignforeignfore';
const fetchedPools = [pool(everstakePool, EVE6_SATURATION)];

export const isCardanoStakedWithEverstake = [
    {
        description: 'hardcoded Everstake pool without any pool data',
        account: cardanoAccount(everstakePool),
        pools: [],
        result: true,
    },
    {
        description: 'pool present only in the fetched list',
        account: cardanoAccount('pool1listedbyapi'),
        pools: [pool('pool1listedbyapi', 50)],
        result: true,
    },
    {
        description: 'foreign pool with pool data available',
        account: cardanoAccount(foreignPool),
        pools: fetchedPools,
        result: false,
    },
    {
        description: 'account without delegation',
        account: cardanoAccount(undefined),
        pools: fetchedPools,
        result: false,
    },
    {
        description: 'non-cardano account',
        account: { networkType: 'ethereum' },
        pools: fetchedPools,
        result: false,
    },
];

export const isCardanoStakedOutsideEverstake = [
    {
        description: 'registered account without a pool is not delegated outside Everstake',
        account: { networkType: 'cardano', misc: { staking: { isActive: true, poolId: null } } },
        pools: [],
        result: false,
    },
    {
        description: 'unregistered account without a pool does not need a provider update',
        account: { networkType: 'cardano', misc: { staking: { isActive: false, poolId: null } } },
        pools: [],
        result: false,
    },
    {
        description: 'foreign pool with pool data available',
        account: cardanoAccount(foreignPool),
        pools: fetchedPools,
        result: true,
    },
    {
        description: 'hardcoded Everstake pool with pool data available',
        account: cardanoAccount(everstakePool),
        pools: fetchedPools,
        result: false,
    },
    {
        description: 'hardcoded Everstake pool without pool data',
        account: cardanoAccount(everstakePool),
        pools: [],
        result: false,
    },
    {
        description: 'foreign pool without pool data (EVERSTAKE_POOLS is the complete set)',
        account: cardanoAccount(foreignPool),
        pools: [],
        result: true,
    },
    {
        description: 'Five Binaries pool without pool data',
        account: cardanoAccount(fiveBinariesPool),
        pools: [],
        result: true,
    },
    {
        description: 'Five Binaries pool with pool data available',
        account: cardanoAccount(fiveBinariesPool),
        pools: fetchedPools,
        result: true,
    },
    {
        description: 'account without delegation',
        account: cardanoAccount(undefined),
        pools: [],
        result: false,
    },
];

export const isCardanoStakedWithFiveBinaries = [
    {
        description: 'Five Binaries pool',
        account: cardanoAccount(fiveBinariesPool),
        result: true,
    },
    {
        description: 'Everstake pool',
        account: cardanoAccount(everstakePool),
        result: false,
    },
    {
        description: 'account without delegation',
        account: cardanoAccount(undefined),
        result: false,
    },
];

const cardanoAccountWithDrep = (
    drep: { drep_id: string; has_script?: boolean } | null,
    isActive = true,
) => ({
    networkType: 'cardano',
    misc: { staking: { poolId: everstakePool, drep, isActive } },
});

const DREP_CIP105_KEY_HASH = 'drep1g2d3y3skgr806wj2ryhhc5ca3akx6vmppde87jq7kgknjmv589e';
const DREP_CIP105_SCRIPT_HASH = 'drep_script1g2d3y3skgr806wj2ryhhc5ca3akx6vmppde87jq7kgknj5wf0ec';
const DREP_CIP129_KEY_HASH = 'drep1yfpfkyjxzeqvalf6fgvj7lznrk8kcmfnvy9hyl6gr6ez6wgsqdglp';
const DREP_CIP129_SCRIPT_HASH = 'drep1ydpfkyjxzeqvalf6fgvj7lznrk8kcmfnvy9hyl6gr6ez6wgsjaelx';

const EVERSTAKE_DREP_CIP105 = 'drep1ectemlv45xsnvenfgkhwsxncfvxev4qllj7x5w6vlfc7kmd9zcs';

const PREDEFINED_DREP_ID = 'drep_always_abstain';

export const getCardanoAccountDrepId = [
    {
        description: 'legacy key hash drep_id is converted',
        account: cardanoAccountWithDrep({ drep_id: EVERSTAKE_DREP_CIP105, has_script: false }),
        result: CARDANO_EVERSTAKE_DREP.bech32,
    },
    {
        description: 'legacy drep_id flagged as a script by the backend',
        account: cardanoAccountWithDrep({ drep_id: DREP_CIP105_KEY_HASH, has_script: true }),
        result: DREP_CIP129_SCRIPT_HASH,
    },
    {
        description: 'CIP-105 script drep_id is converted',
        account: cardanoAccountWithDrep({ drep_id: DREP_CIP105_SCRIPT_HASH }),
        result: DREP_CIP129_SCRIPT_HASH,
    },
    {
        description: 'an already canonical drep_id',
        account: cardanoAccountWithDrep({ drep_id: DREP_CIP129_KEY_HASH, has_script: false }),
        result: DREP_CIP129_KEY_HASH,
    },
    {
        description: 'a predefined drep_id passes through unchanged',
        account: cardanoAccountWithDrep({ drep_id: PREDEFINED_DREP_ID, has_script: false }),
        result: PREDEFINED_DREP_ID,
    },
    {
        description: 'account without delegation',
        account: cardanoAccountWithDrep(null),
        result: null,
    },
    {
        description: 'account whose backend drep_id is empty',
        account: cardanoAccountWithDrep({ drep_id: '' }),
        result: null,
    },
    {
        description: 'non-cardano account',
        account: { networkType: 'ethereum' },
        result: null,
    },
];

export const hasCardanoLiveVoteDelegation = [
    {
        description: 'registered account voting for a DRep',
        account: cardanoAccountWithDrep({ drep_id: CARDANO_EVERSTAKE_DREP.bech32 }),
        result: true,
    },
    {
        description: 'registered account voting for a DRep reported in the legacy spelling',
        account: cardanoAccountWithDrep({ drep_id: EVERSTAKE_DREP_CIP105 }),
        result: true,
    },
    {
        description: 'registered account voting to always abstain',
        account: cardanoAccountWithDrep({ drep_id: PREDEFINED_DREP_ID }),
        result: true,
    },
    {
        description: 'registered account without a pool, still voting for a DRep',
        account: {
            networkType: 'cardano',
            misc: {
                staking: {
                    poolId: null,
                    drep: { drep_id: CARDANO_EVERSTAKE_DREP.bech32 },
                    isActive: true,
                },
            },
        },
        result: true,
    },
    {
        description: 'registered account with no vote delegation',
        account: cardanoAccountWithDrep(null),
        result: false,
    },
    {
        description: 'unregistered account, whose reported DRep is stale',
        account: cardanoAccountWithDrep({ drep_id: CARDANO_EVERSTAKE_DREP.bech32 }, false),
        result: false,
    },
    {
        description: 'non-cardano account',
        account: { networkType: 'ethereum' },
        result: false,
    },
];

const cardanoAccountWithRewards = (
    rewards: string,
    drep: { drep_id: string } | null,
    isActive = true,
) => ({
    networkType: 'cardano',
    misc: { staking: { poolId: everstakePool, drep, isActive, rewards } },
});

export const isCardanoWithdrawalBlockedByMissingDrep = [
    {
        description: 'rewards on an account with no vote delegation',
        account: cardanoAccountWithRewards('1000000', null),
        result: true,
    },
    {
        description: 'rewards on an account voting for a DRep',
        account: cardanoAccountWithRewards('1000000', { drep_id: CARDANO_EVERSTAKE_DREP.bech32 }),
        result: false,
    },
    {
        description: 'no rewards on an account with no vote delegation',
        account: cardanoAccountWithRewards('0', null),
        result: false,
    },
    {
        description: 'rewards on an unregistered account, whose reported DRep is stale',
        account: cardanoAccountWithRewards(
            '1000000',
            { drep_id: CARDANO_EVERSTAKE_DREP.bech32 },
            false,
        ),
        result: true,
    },
    {
        description: 'non-cardano account',
        account: { networkType: 'ethereum' },
        result: false,
    },
];
