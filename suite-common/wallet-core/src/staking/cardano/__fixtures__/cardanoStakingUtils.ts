import { EVERSTAKE_POOLS, FIVE_BINARIES_POOLS } from '@suite-common/wallet-config';
import { CARDANO_EVERSTAKE_DREP } from '@suite-common/wallet-constants';

const cardanoAccount = (poolId?: string) => ({
    networkType: 'cardano',
    misc: { staking: { poolId } },
});

const [everstakePool] = EVERSTAKE_POOLS as [string];
const [fiveBinariesPool] = FIVE_BINARIES_POOLS as [string];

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
