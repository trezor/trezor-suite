import { type Account } from '@suite-common/wallet-types';
import { mockAccountKey } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

export const mockAccounts: Account[] = [
    {
        deviceState: 'mvbu1Gdy8SUjTenqerxUaZyYjmveZvt33q@C906E19794613145E3DF45F4:0',
        index: 0,
        path: "m/84'/0'/0'",
        descriptor: asAccountDescriptor(
            'zpub6rszzdAK6RuafeRwyN8z1cgWcXCuKbLmjjfnrW4fWKtcoXQ8787214pNJjnBG5UATyghuNzjn6Lfp5k5xymrLFJnCy46bMYJPyZsbpFGagT',
        ),
        key: mockAccountKey({
            descriptor:
                'zpub6rszzdAK6RuafeRwyN8z1cgWcXCuKbLmjjfnrW4fWKtcoXQ8787214pNJjnBG5UATyghuNzjn6Lfp5k5xymrLFJnCy46bMYJPyZsbpFGagT',
            symbol: asNetworkSymbol('btc'),
            deviceStaticSessionId: 'mvbu1Gdy8SUjTenqerxUaZyYjmveZvt33q@C906E19794613145E3DF45F4:0',
        }),
        accountType: 'normal',
        symbol: asNetworkSymbol('btc'),
        empty: false,
        visible: true,
        balance: '0',
        availableBalance: '0',
        formattedBalance: '0',
        tokens: [],
        addresses: {
            change: [
                {
                    address: 'bc1qktmhrsmsenepnnfst8x6j27l0uqv7ggrg8x38q',
                    path: "m/84'/0'/0'/1/0",
                    transfers: 0,
                    balance: '0',
                    sent: '0',
                    received: '0',
                },
                {
                    address: 'bc1q0tl5v4u3ct2xgf8cmzgsgx2t76vxpzy5y7afuj',
                    path: "m/84'/0'/0'/1/1",
                    transfers: 0,
                    balance: '0',
                    sent: '0',
                    received: '0',
                },
            ],
            used: [
                {
                    address: 'bc1qannfxke2tfd4l7vhepehpvt05y83v3qsf6nfkk',
                    path: "m/84'/0'/0'/0/0",
                    transfers: 10,
                    balance: '0',
                    sent: '129992',
                    received: '129992',
                },
                {
                    address: 'bc1q7e6qu5smalrpgqrx9k2gnf0hgjyref5p36ru2m',
                    path: "m/84'/0'/0'/0/1",
                    transfers: 2,
                    balance: '0',
                    sent: '7086',
                    received: '7086',
                },
            ],
            unused: [
                {
                    address: 'bc1qfcjv620stvtzjeelg26ncgww8ks49zy8lracjz',
                    path: "m/84'/0'/0'/0/5",
                    transfers: 0,
                    balance: '0',
                    sent: '0',
                    received: '0',
                },
                {
                    address: 'bc1quqgq44wq0zjh6d920zs42nsy4n4ev5vt8nxke4',
                    path: "m/84'/0'/0'/0/6",
                    transfers: 0,
                    balance: '0',
                    sent: '0',
                    received: '0',
                },
            ],
        },
        utxo: [],
        history: {
            total: 17,
            unconfirmed: 0,
        },
        metadata: {
            key: 'xpub6DDUPHpUo4pcy43iJeZjbSVWGav1SMMmuWdMHiGtkK8rhKmfbomtkwW6GKs1GGAKehT6QRocrmda3WWxXawpjmwaUHfFRXuKrXSapdckEYF',
            1: {
                fileName: '',
                aesKey: '',
            },
        },
        networkType: 'bitcoin',
        page: {
            index: 1,
            size: 25,
            total: 1,
        },
        misc: undefined,
        marker: undefined,
        stellarCursor: undefined,
    },
    {
        deviceState: 'mvbu1Gdy8SUjTenqerxUaZyYjmveZvt33q@C906E19794613145E3DF45F4:0',
        index: 0,
        path: "m/86'/0'/0'",
        descriptor: asAccountDescriptor(
            "tr([5c9e228d/86'/0'/0']xpub6Bw885JisRbcKmowfBvMmCxaFHodKn1VpmRmctmJJoM8D4DzyP4qJv8ZdD9V9r3SSGjmK2KJEDnvLH6f1Q4HrobEvnCeKydNvf1eir3RHZk/<0;1>/*)",
        ),
        key: mockAccountKey({
            descriptor:
                "tr([5c9e228d/86'/0'/0']xpub6Bw885JisRbcKmowfBvMmCxaFHodKn1VpmRmctmJJoM8D4DzyP4qJv8ZdD9V9r3SSGjmK2KJEDnvLH6f1Q4HrobEvnCeKydNvf1eir3RHZk/<0;1>/*)",
            symbol: asNetworkSymbol('btc'),
            deviceStaticSessionId: 'mvbu1Gdy8SUjTenqerxUaZyYjmveZvt33q@C906E19794613145E3DF45F4:0',
        }),
        accountType: 'taproot',
        symbol: asNetworkSymbol('btc'),
        empty: false,
        visible: true,
        balance: '0',
        availableBalance: '0',
        formattedBalance: '0',
        tokens: [],
        addresses: {
            change: [
                {
                    address: 'bc1pgxdrjnuj9nktxhknwpc5ynu7d0ly68mjqmx39l9xtcpu7zpqmk7qnyecgs',
                    path: "m/86'/0'/0'/1/16",
                    transfers: 0,
                    balance: '0',
                    sent: '0',
                    received: '0',
                },
                {
                    address: 'bc1p47uug6jgnfakskkwdddg0qlv6ev9dexxu9qaadnlauhhnqlx2rus5s8usa',
                    path: "m/86'/0'/0'/1/17",
                    transfers: 0,
                    balance: '0',
                    sent: '0',
                    received: '0',
                },
            ],
            used: [
                {
                    address: 'bc1ptxs597p3fnpd8gwut5p467ulsydae3rp9z75hd99w8k3ljr9g9rqx6ynaw',
                    path: "m/86'/0'/0'/0/0",
                    transfers: 2,
                    balance: '0',
                    sent: '4065',
                    received: '4065',
                },
            ],
            unused: [
                {
                    address: 'bc1plca7n9vs7d906nwlqyvk0d0jxnxss6x7w3x2y879quuvj8xn3p3s7vrrl2',
                    path: "m/86'/0'/0'/0/1",
                    transfers: 0,
                    balance: '0',
                    sent: '0',
                    received: '0',
                },
                {
                    address: 'bc1pks4em3l8vg4zyk5xpcmgygh7elkhu03z3fqj48a2a2lv948cn4hsyltl3h',
                    path: "m/86'/0'/0'/0/2",
                    transfers: 0,
                    balance: '0',
                    sent: '0',
                    received: '0',
                },
            ],
        },
        utxo: [],
        history: {
            total: 2,
            unconfirmed: 0,
        },
        metadata: {
            key: 'xpub6Bw885JisRbcKmowfBvMmCxaFHodKn1VpmRmctmJJoM8D4DzyP4qJv8ZdD9V9r3SSGjmK2KJEDnvLH6f1Q4HrobEvnCeKydNvf1eir3RHZk',
            1: {
                fileName: '',
                aesKey: '',
            },
        },
        networkType: 'bitcoin',
        page: {
            index: 1,
            size: 25,
            total: 1,
        },
        misc: undefined,
        marker: undefined,
        stellarCursor: undefined,
    },
];
