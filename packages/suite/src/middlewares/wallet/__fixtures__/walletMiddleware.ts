import { type SelectedAccountState } from '@suite/account';
import { type RouterState } from '@suite/router';
import {
    WALLET_SETTINGS,
    accountsActions,
    convertSendFormDraftsBtcAmountUnitsThunk,
    sendFormActions,
} from '@suite-common/wallet-core';
import {
    type Account,
    type AccountBase,
    type FormState as SendFormState,
} from '@suite-common/wallet-types';
import { mockAccountKey } from '@suite-common/wallet-types/mocks';
import { PROTO } from '@trezor/connect';
import { type Output, asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

export const blockchainSubscription: Array<{
    description: string;
    initialAccounts: Pick<AccountBase, 'descriptor' | 'symbol'>[];
    actions: Array<any>;
    result: {
        subscribe: {
            called: number;
            accounts?: Pick<AccountBase, 'descriptor' | 'symbol'>[];
            coin?: NetworkSymbol;
        };
        disconnect?: {
            called: number;
            coin?: NetworkSymbol;
        };
    };
}> = [
    {
        description: 'create account, only one subscribed',
        initialAccounts: [{ descriptor: asAccountDescriptor('1'), symbol: asNetworkSymbol('ltc') }],
        actions: [
            {
                type: accountsActions.createAccount.type,
                payload: {
                    account: { descriptor: '1', symbol: 'btc' },
                    supportedNetworks: ['btc'],
                },
            },
        ],
        result: {
            subscribe: {
                called: 1,
                accounts: [
                    { descriptor: asAccountDescriptor('1'), symbol: asNetworkSymbol('btc') },
                ],
                coin: asNetworkSymbol('btc'),
            },
        },
    },
    {
        description: 'remove account, one subscription remain',
        initialAccounts: [
            { descriptor: asAccountDescriptor('1'), symbol: asNetworkSymbol('eth') },
            { descriptor: asAccountDescriptor('2'), symbol: asNetworkSymbol('eth') },
        ],
        actions: [
            {
                type: accountsActions.removeAccount.type,
                payload: [{ descriptor: asAccountDescriptor('1'), symbol: 'eth' }],
            },
        ],
        result: {
            subscribe: {
                called: 1,
                accounts: [
                    { descriptor: asAccountDescriptor('2'), symbol: asNetworkSymbol('eth') },
                ],
                coin: asNetworkSymbol('eth'),
            },
            disconnect: {
                called: 1,
            },
        },
    },
    {
        description: 'remove account and disconnect backend',
        initialAccounts: [
            { descriptor: asAccountDescriptor('1'), symbol: asNetworkSymbol('btc') },
            { descriptor: asAccountDescriptor('2'), symbol: asNetworkSymbol('btc') },
        ],
        actions: [
            {
                type: accountsActions.removeAccount.type,
                payload: [
                    { descriptor: asAccountDescriptor('1'), symbol: 'eth' },
                    { descriptor: asAccountDescriptor('2'), symbol: 'eth' },
                ],
            },
        ],
        result: {
            subscribe: {
                called: 0,
            },
            disconnect: {
                called: 2,
                coin: asNetworkSymbol('eth'),
            },
        },
    },
    {
        description: 'disconnect LTC backend, subscribe one account on BTC backend',
        initialAccounts: [
            { descriptor: asAccountDescriptor('1btc'), symbol: asNetworkSymbol('btc') },
            { descriptor: asAccountDescriptor('2btc'), symbol: asNetworkSymbol('btc') },
            { descriptor: asAccountDescriptor('1ltc'), symbol: asNetworkSymbol('ltc') },
            { descriptor: asAccountDescriptor('2ltc'), symbol: asNetworkSymbol('ltc') },
        ],
        actions: [
            {
                type: accountsActions.removeAccount.type,
                payload: [
                    { descriptor: asAccountDescriptor('1btc'), symbol: 'btc' },
                    { descriptor: asAccountDescriptor('1ltc'), symbol: 'ltc' },
                    { descriptor: asAccountDescriptor('2ltc'), symbol: 'ltc' },
                ],
            },
        ],
        result: {
            subscribe: {
                called: 1,
                accounts: [
                    { descriptor: asAccountDescriptor('2btc'), symbol: asNetworkSymbol('btc') },
                ],
                coin: asNetworkSymbol('btc'),
            },
            disconnect: {
                called: 1,
                coin: asNetworkSymbol('ltc'),
            },
        },
    },
];

const accountOneKey = mockAccountKey({ descriptor: 'one' });
const accountTwoKey = mockAccountKey({ descriptor: 'two', symbol: asNetworkSymbol('regtest') });

export const draftsFixtures = [
    {
        initialState: {
            router: {
                route: {
                    name: 'wallet-send',
                },
            } as RouterState,
            settings: { bitcoinAmountUnit: PROTO.AmountUnit.BITCOIN },
            accounts: [
                {
                    key: accountOneKey,
                    networkType: 'bitcoin',
                    symbol: 'btc',
                    accountType: 'normal',
                } as Account,
                {
                    key: accountTwoKey,
                    networkType: 'bitcoin',
                    symbol: 'regtest',
                    accountType: 'normal',
                } as Account,
            ],
            selectedAccount: {
                status: 'loaded',
                account: {
                    key: accountOneKey,
                    networkType: 'bitcoin',
                    symbol: 'btc',
                    accountType: 'normal',
                },
            } as SelectedAccountState,
            send: {
                drafts: {
                    [accountOneKey]: {
                        outputs: [
                            {
                                amount: '0.00001',
                            } as Output,
                            {
                                amount: '0.00002',
                            } as Output,
                        ],
                    } as SendFormState,
                    [accountTwoKey]: {
                        outputs: [
                            {
                                amount: '0.00003',
                            } as Output,
                            {
                                amount: '0.00004',
                            } as Output,
                        ],
                    } as SendFormState,
                },
            },
        },
        action: {
            type: WALLET_SETTINGS.SET_BITCOIN_AMOUNT_UNITS,
            payload: PROTO.AmountUnit.SATOSHI,
        },
        expectedActions: [
            {
                type: WALLET_SETTINGS.SET_BITCOIN_AMOUNT_UNITS,
                payload: PROTO.AmountUnit.SATOSHI,
            },
            {
                type: convertSendFormDraftsBtcAmountUnitsThunk.pending.type,
            },
            {
                type: sendFormActions.storeDraft.type,
                payload: {
                    accountKey: accountTwoKey,
                    formState: {
                        outputs: [
                            {
                                amount: '3000',
                            },
                            {
                                amount: '4000',
                            },
                        ],
                    },
                },
            },
        ],
        expectedDrafts: {
            [accountOneKey]: {
                outputs: [
                    {
                        amount: '0.00001',
                    },
                    {
                        amount: '0.00002',
                    },
                ],
            },
            [accountTwoKey]: {
                outputs: [
                    {
                        amount: '3000',
                    },
                    {
                        amount: '4000',
                    },
                ],
            },
        },
    },
];
