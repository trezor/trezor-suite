import { gotoThunk } from '@suite/router';
import { notificationsActions } from '@suite-common/toast-notifications';
import { accountsActions } from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { mockAccountKey } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import * as COINJOIN from '../coinjoinConstants';
import type { CoinjoinSessionParameters } from '../coinjoinTypes';

type FixtureResult = {
    actions: string[];
};

/** Partial state passed directly to the test store initializer. */
type FixtureState = unknown;

/** Opaque mock responses passed directly to setTrezorConnectFixtures. */
type ConnectFixtures = unknown;

type CreateCoinjoinAccountFixture = {
    description: string;
    connect?: ConnectFixtures;
    params: {
        network: {
            symbol: string;
            networkType: string;
        };
        account: {
            accountType: string;
            bip43Path?: string;
        };
    };
    result: FixtureResult;
};

type StartCoinjoinSessionFixture = {
    description: string;
    connect?: ConnectFixtures;
    state?: FixtureState;
    params: Partial<Account>;
    result: FixtureResult;
};

type CoinjoinSessionFixture = {
    description: string;
    client?: string;
    state: FixtureState;
    param: AccountKey;
    result: FixtureResult;
};

type RestoreCoinjoinAccountsFixture = {
    description: string;
    state: FixtureState;
    result: FixtureResult;
};

type CoordinatorFeeRateFixture = {
    connect: ConnectFixtures;
    account: Partial<Account>;
    accountKey: AccountKey;
    sessionParams: Partial<CoinjoinSessionParameters>;
    startState: FixtureState;
    restoreState: FixtureState;
    authorizedFeeRate: number;
};

const ACCOUNT_KEY_12345 = mockAccountKey({ descriptor: '12345' });

const ACCOUNT: Partial<Account> = {
    accountType: 'coinjoin',
    backendType: 'coinjoin',
    symbol: asNetworkSymbol('btc'),
    deviceState: '1stTestnetAddress@device_id:0',
    key: ACCOUNT_KEY_12345,
};

const CJ_ACCOUNT = {
    key: ACCOUNT.key,
    symbol: ACCOUNT.symbol,
};

const SESSION = { signedRounds: [] as string[], maxRounds: 10 };

export const createCoinjoinAccount: CreateCoinjoinAccountFixture[] = [
    {
        description: 'unsupported coinjoin client',
        params: {
            network: {
                symbol: 'ltc', // only btc is supported in tests
                networkType: 'bitcoin',
            },
            account: { accountType: 'coinjoin' },
        },
        result: {
            actions: [],
        },
    },
    {
        description: 'path not unlocked',
        connect: {
            success: false,
            error: {
                message: 'Canceled',
            },
        },
        params: {
            network: {
                symbol: 'btc',
                networkType: 'bitcoin',
            },
            account: {
                accountType: 'coinjoin',
            },
        },
        result: {
            actions: [
                COINJOIN.CLIENT_ENABLE,
                COINJOIN.CLIENT_ENABLE_SUCCESS,
                COINJOIN.ACCOUNT_PRELOADING,
                notificationsActions.addToast.type,
                COINJOIN.CLIENT_DISABLE,
                COINJOIN.ACCOUNT_PRELOADING,
            ],
        },
    },
    {
        description: 'public key not given',
        connect: [
            {
                success: true, // unlockPath
            },
            {
                success: false, // getPublicKey
                error: {
                    message: 'Forbidden key path',
                },
            },
        ],
        params: {
            network: {
                symbol: 'btc',
                networkType: 'bitcoin',
            },
            account: {
                accountType: 'coinjoin',
                bip43Path: "m/10025'/1'/i'/1'",
            },
        },
        result: {
            actions: [
                COINJOIN.CLIENT_ENABLE,
                COINJOIN.CLIENT_ENABLE_SUCCESS,
                COINJOIN.ACCOUNT_PRELOADING,
                notificationsActions.addToast.type,
                COINJOIN.CLIENT_DISABLE,
                COINJOIN.ACCOUNT_PRELOADING,
            ],
        },
    },
    {
        description: 'success',
        connect: [
            {
                success: true, // unlockPath
            },
            {
                success: true, // getPublicKey
                payload: {
                    xpub: 'legacy-xpub',
                    xpubSegwit: 'xpub',
                },
            },
            {
                success: true, // getAccountInfo
                payload: {
                    xpub: 'legacy-xpub',
                    xpubSegwit: 'xpub',
                },
            },
        ],
        params: {
            network: {
                symbol: 'btc',
                networkType: 'bitcoin',
            },
            account: {
                accountType: 'coinjoin',
                bip43Path: "m/10025'/1'/i'/1'",
            },
        },
        result: {
            actions: [
                COINJOIN.CLIENT_ENABLE,
                COINJOIN.CLIENT_ENABLE_SUCCESS,
                COINJOIN.ACCOUNT_PRELOADING,
                accountsActions.createAccount.type,
                COINJOIN.ACCOUNT_DISCOVERY_RESET,
                COINJOIN.ACCOUNT_PRELOADING,
                gotoThunk.pending.type,
                accountsActions.startCoinjoinAccountSync.type,
                COINJOIN.ACCOUNT_DISCOVERY_PROGRESS,
                gotoThunk.fulfilled.type,
                COINJOIN.ACCOUNT_SET_LIQUIDITY_CLUE,
                accountsActions.updateAccount.type,
                accountsActions.endCoinjoinAccountSync.type,
            ],
        },
    },
];

export const startCoinjoinSession: StartCoinjoinSessionFixture[] = [
    {
        description: 'client not found',
        params: {
            ...ACCOUNT,
            symbol: asNetworkSymbol('ltc'), // only btc is supported in tests
        },
        result: {
            actions: [],
        },
    },
    {
        description: 'authorizeCoinjoin cancelled',
        connect: {
            success: false,
            error: {
                message: 'Canceled',
            },
        },
        state: {
            coinjoin: {
                accounts: [CJ_ACCOUNT],
            },
        },
        params: ACCOUNT,
        result: {
            actions: [
                COINJOIN.CLIENT_ENABLE,
                COINJOIN.CLIENT_ENABLE_SUCCESS,
                COINJOIN.SESSION_STARTING,
                COINJOIN.ACCOUNT_AUTHORIZE,
                COINJOIN.ACCOUNT_AUTHORIZE_FAILED,
                notificationsActions.addToast.type,
                COINJOIN.SESSION_STARTING,
            ],
        },
    },
    {
        description: 'success',
        connect: {
            success: true,
            payload: {
                message: 'Authorized',
            },
        },
        state: {
            coinjoin: {
                accounts: [CJ_ACCOUNT],
            },
        },
        params: ACCOUNT,
        result: {
            actions: [
                COINJOIN.CLIENT_ENABLE,
                COINJOIN.CLIENT_ENABLE_SUCCESS,
                COINJOIN.SESSION_STARTING,
                COINJOIN.ACCOUNT_AUTHORIZE,
                COINJOIN.ACCOUNT_AUTHORIZE_SUCCESS,
                gotoThunk.pending.type,
                COINJOIN.SESSION_STARTING,
            ],
        },
    },
];

export const stopCoinjoinSession: CoinjoinSessionFixture[] = [
    {
        description: 'client not found',
        state: {
            accounts: [ACCOUNT],
            coinjoin: {
                accounts: [{ key: ACCOUNT.key }],
            },
        },
        param: mockAccountKey({ descriptor: '000' }),
        result: {
            actions: [],
        },
    },
    {
        description: 'success',
        client: 'btc',
        state: {
            accounts: [ACCOUNT],
            coinjoin: {
                accounts: [{ key: ACCOUNT.key }],
            },
        },
        param: ACCOUNT_KEY_12345,
        result: {
            actions: ['@coinjoin/account-unregister'],
        },
    },
];

export const restoreCoinjoinAccounts: RestoreCoinjoinAccountsFixture[] = [
    {
        description: 'four accounts, two networks, one success, one errored',
        state: {
            accounts: [
                { key: 'account-1', symbol: 'regtest' }, // regtest is not supported in tests
                { key: 'account-2', symbol: 'regtest' },
                { key: 'account-A', symbol: 'btc' },
                { key: 'account-B', symbol: 'btc' },
            ],
            coinjoin: {
                clients: {},
                accounts: [
                    { key: 'account-2', symbol: 'regtest', session: { ...SESSION, paused: true } },
                    { key: 'account-B', symbol: 'regtest', session: { ...SESSION, paused: true } },
                    { key: 'account-A', symbol: 'btc', session: SESSION },
                    { key: 'account-1', symbol: 'btc', session: { ...SESSION, paused: true } },
                ],
            },
        },
        result: {
            actions: [
                COINJOIN.CLIENT_ENABLE,
                COINJOIN.CLIENT_DISABLE,
                notificationsActions.addToast.type, // failed account 1 + 2 client init
                COINJOIN.CLIENT_ENABLE,
                COINJOIN.CLIENT_ENABLE_SUCCESS, // success account A + B client init
            ],
        },
    },
];

export const restoreCoinjoinSession: CoinjoinSessionFixture[] = [
    {
        description: 'restore one paused coinjoin session',
        client: 'btc',
        state: {
            accounts: [ACCOUNT],
            coinjoin: {
                accounts: [{ ...CJ_ACCOUNT, session: { ...SESSION, paused: true } }],
            },
        },
        param: ACCOUNT_KEY_12345,
        result: {
            actions: [
                COINJOIN.SESSION_STARTING,
                COINJOIN.SESSION_RESTORE,
                COINJOIN.SESSION_STARTING,
            ],
        },
    },
];

// 0.0003 * 10 ** 8 is 29999.999999999996, the firmware takes the authorized rate as uint32.
const SUB_UNIT_COORDINATOR_FEE_RATE = 0.0003;

export const coordinatorFeeRateInFirmwareUnits: CoordinatorFeeRateFixture = {
    connect: {
        success: true,
        payload: {
            message: 'Authorized',
        },
    },
    account: ACCOUNT,
    accountKey: ACCOUNT_KEY_12345,
    sessionParams: { maxCoordinatorFeeRate: SUB_UNIT_COORDINATOR_FEE_RATE },
    startState: {
        coinjoin: {
            accounts: [CJ_ACCOUNT],
        },
    },
    restoreState: {
        accounts: [ACCOUNT],
        coinjoin: {
            accounts: [
                {
                    ...CJ_ACCOUNT,
                    session: {
                        ...SESSION,
                        paused: true,
                        maxCoordinatorFeeRate: SUB_UNIT_COORDINATOR_FEE_RATE,
                    },
                },
            ],
        },
    },
    authorizedFeeRate: 30000,
};
