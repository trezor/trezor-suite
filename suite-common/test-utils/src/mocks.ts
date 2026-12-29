/* WARNING! This file should be imported ONLY in tests! */

import { type Action, type GuideNode, type MessageSystem } from '@suite-common/suite-types';
import { type FeeInfo } from '@suite-common/wallet-types';
import type { AccountUtxo, TrezorConnectPrivilegedAPI } from '@trezor/connect';
import { DeviceModelInternal } from '@trezor/device-utils';
import {
    type WalletAccountTransaction,
    asAccountDescriptor,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

const getWalletTransaction = (t?: Partial<WalletAccountTransaction>): WalletAccountTransaction => ({
    descriptor: asAccountDescriptor(
        'zpub6rszzdAK6RuafeRwyN8z1cgWcXCuKbLmjjfnrW4fWKtcoXQ8787214pNJjnBG5UATyghuNzjn6Lfp5k5xymrLFJnCy46bMYJPyZsbpFGagT',
    ),
    deviceState: '1stTestnetAddress@device_id:0',
    symbol: asNetworkSymbol('btc'),
    type: 'sent',
    txid: '7e58757f43015242c0efa29447bea4583336f2358fdff587b52bbe040ad8982a',
    blockTime: 1565797979,
    blockHeight: 590093,
    blockHash: '00000000000000000017277948d61a631dae6cce1d7fb501301b825599189f51',
    amount: '1000',
    fee: '144',
    targets: [
        {
            addresses: ['mvbu1Gdy8SUjTenqerxUaZyYjmveZvt33q'],
            amount: '1000',
            isAccountTarget: true,
            isAddress: true,
            n: 1,
        },
    ],
    tokens: [],
    internalTransfers: [],
    details: {
        vin: [
            {
                addresses: ['tb1q4nytpy37cuz8yndtfqpau4nzsva0jh787ny3yg'],
                isAddress: true,
                n: 0,
                sequence: 4294967294,
                txid: 'c894b064beb2f9be4b0d64cffcd89da2e8dc6decac399f5617323a303e07e4e1',
                value: '80720012',
            },
        ],
        vout: [
            {
                addresses: ['tb1q4s560ew83wcd6lcjg7uku9qlx4p6gwh74q4jap'],
                hex: '0014ac29a7e5c78bb0dd7f1247b96e141f3543a43afe',
                isAddress: true,
                n: 0,
                value: '80718868',
            },
            {
                addresses: ['mvbu1Gdy8SUjTenqerxUaZyYjmveZvt33q'],
                hex: '76a914a579388225827d9f2fe9014add644487808c695d88ac',
                isAddress: true,
                n: 1,
                value: '1000',
            },
        ],
        size: 225,
        totalInput: '80720012',
        totalOutput: '80719868',
    },
    ...t,
});

const getMessageSystemConfig = (
    root?: Partial<MessageSystem>,
    action1?: Partial<Action>,
    action2?: Partial<Action>,
): MessageSystem => ({
    version: 1,
    timestamp: '2021-03-03T03:48:16+00:00',
    sequence: 1,
    actions: [
        {
            conditions: [
                {
                    duration: {
                        from: '2021-03-01T12:10:00.000Z',
                        to: '2022-01-31T12:10:00.000Z',
                    },
                    os: {
                        macos: ['10.14', '10.18', '11'],
                        linux: '<20.04',
                        windows: '!',
                        android: '*',
                        ios: '13',
                        chromeos: '*',
                    },
                    environment: {
                        desktop: '<21.5',
                        mobile: '!',
                        web: '<22',
                    },
                    browser: {
                        firefox: ['82', '83'],
                        chrome: '*',
                        chromium: '!',
                    },
                    settings: [
                        {
                            tor: true,
                            btc: true,
                        },
                        {
                            tor: false,
                            ltc: true,
                        },
                    ],
                    transport: {
                        bridge: ['2.0.30', '2.0.27'],
                        webusbplugin: '*',
                    },
                    devices: [
                        {
                            model: DeviceModelInternal.T2T1,
                            firmware: '2.1.1',
                            bootloader: '*',
                            firmwareRevision: '*',
                            variant: 'universal',
                            vendor: 'trezor.io',
                        },
                    ],
                },
            ],
            message: {
                id: '0f3ec64d-c3e4-4787-8106-162f3ac14c34',
                priority: 10,
                dismissible: true,
                variant: 'warning',
                category: 'banner',
                content: {
                    en: 'New Trezor firmware is available!',
                    es: 'El nuevo firmware de Trezor está disponible!',
                    cs: 'Nová verze Trezor firmware je k dispozici',
                    ru: 'Доступна новая прошивка Trezor!',
                    ja: '新しいTrezorファームウェアが利用可能です！',
                    hu: 'Új Trezor firmware érhető el!',
                    uk: 'Доступний новий прошивка Trezor!',
                    fr: 'Le nouveau firmware Trezor est disponible!',
                    de: 'Neue Trezor-Firmware verfügbar!',
                    pt: 'Nova firmware Trezor está disponível!',
                    it: 'Il nuovo firmware Trezor è disponibile!',
                    tr: "Yeni Trezor firmware'i mevcut!",
                },
                cta: {
                    action: 'internal-link',
                    link: 'settings-device',
                    anchor: '@device-settings/firmware-version',
                    label: {
                        en: 'Update now',
                        es: 'Actualizar ahora',
                        cs: 'Aktualizovat',
                        ru: 'Обновить сейчас',
                        ja: '今すぐアップデート',
                        hu: 'Frissítés most',
                        uk: 'Оновити зараз',
                        fr: 'Mettre à jour maintenant',
                        de: 'Jetzt aktualisieren',
                        pt: 'Atualize agora',
                        it: 'Aggiorna ora',
                        tr: 'Şimdi güncelle',
                    },
                },
            },
            ...action1,
        },
        {
            conditions: [],
            message: {
                id: '5213c64d-c3e4-4787-8106-162f3ac14c34',
                priority: 8,
                dismissible: false,
                variant: 'info',
                category: ['banner', 'context', 'modal'],
                content: {
                    en: 'New Trezor app is available!',
                    es: 'La nueva aplicación Trezor está disponible!',
                    cs: 'Nová Trezor aplikace je k dispozici!',
                    ru: 'Доступно новое приложение Trezor!',
                    ja: '新しいTrezorアプリが利用可能になりました！',
                    hu: 'Új Trezor alkalmazás érhető el!',
                    uk: 'Доступний новий додаток Trezor!',
                    fr: 'La nouvelle application Trezor est disponible!',
                    de: 'Neue Trezor-App verfügbar!',
                    pt: 'Nova aplicação Trezor está disponível!',
                    it: 'La nuova app Trezor è disponibile!',
                    tr: 'Yeni Trezor uygulaması mevcut!',
                },
                cta: {
                    action: 'external-link',
                    link: 'https://example.com/',
                    label: {
                        en: 'Download now',
                        es: 'Descargar ahora',
                        cs: 'Stáhnout nyní',
                        ru: 'Скачать сейчас',
                        ja: '今すぐダウンロードする',
                        hu: 'Letöltés most',
                        uk: 'Завантажити зараз',
                        fr: 'Télécharger maintenant',
                        de: 'Jetzt herunterladen',
                        pt: 'Baixar agora',
                        it: 'Scarica ora',
                        tr: 'Şimdi indir',
                    },
                },
                modal: {
                    title: {
                        en: 'Update now',
                        es: 'Actualizar ahora',
                        cs: 'Aktualizovat',
                        ru: 'Обновить сейчас',
                        ja: '今すぐアップデートする',
                        hu: 'Frissítés most',
                        uk: 'Оновити зараз',
                        fr: 'Mettre à jour maintenant',
                        de: 'Jetzt aktualisieren',
                        pt: 'Atualize agora',
                        it: 'Aggiorna ora',
                        tr: 'Şimdi güncelle',
                    },
                    image: 'https://example.com/example.png',
                },
                context: {
                    domain: ['coins.*.receive', 'coins.btc'],
                },
            },
            ...action2,
        },
    ],
    experiments: [
        {
            conditions: [],
            experiment: {
                id: '3bed56a4-ecd8-4e0f-9e5f-014b484c2aff',
                groups: [
                    {
                        variant: 'A',
                        percentage: 25,
                    },
                    {
                        variant: 'B',
                        percentage: 10,
                    },
                ],
            },
        },
        {
            conditions: [],
            experiment: {
                id: '3bed56a4-ecd8-4e0f-9e5f-014b484c2afa',
                groups: [
                    {
                        variant: 'A',
                        percentage: 25,
                    },
                    {
                        variant: 'B',
                        percentage: 75,
                    },
                ],
            },
        },
    ],
    ...root,
});

const getGuideNode = (type: string, id?: string): GuideNode => {
    let result: GuideNode;
    if (type === 'page' && id === '/') {
        result = {
            type: 'page',
            id: '/',
            locales: ['en-us'],
            title: {
                'en-us': 'Locktime',
            },
        };
    } else if (type === 'page' && id !== '/') {
        result = {
            type: 'page',
            id: '/suite-basics/send/locktime.md',
            locales: ['en-us'],
            title: {
                'en-us': 'Locktime',
            },
        };
    } else {
        result = {
            type: 'category',
            id: '/',
            locales: ['en-us'],
            title: {
                'en-us': 'test title',
            },
            children: [
                {
                    type: 'category',
                    id: '/privacy',
                    locales: ['en-us'],
                    title: {
                        'en-us': 'Privacy',
                    },
                    children: [],
                },
                {
                    type: 'category',
                    id: '/security',
                    locales: ['en-us'],
                    title: {
                        'en-us': 'Security',
                    },
                    children: [
                        {
                            type: 'category',
                            id: '/security/suite-basics',
                            locales: ['en-us'],
                            title: {
                                'en-us': 'Suite basics',
                            },
                            children: [
                                {
                                    type: 'category',
                                    id: '/security/suite-basics/send',
                                    locales: ['en-us'],
                                    title: {
                                        'en-us': 'Send',
                                    },
                                    children: [],
                                },
                            ],
                        },
                    ],
                },
            ],
        };
    }

    return result;
};

const getUtxo = (utxo: Partial<AccountUtxo>): AccountUtxo => ({
    address: 'tb1q4nytpy37cuz8yndtfqpau4nzsva0jh787ny3yg',
    amount: '1',
    blockHeight: 590093,
    confirmations: 1,
    path: "m/44'/60'/0'/0/1",
    txid: '7e58757f43015242c0efa29447bea4583336f2358fdff587b52bbe040ad8982a',
    vout: 1,
    ...utxo,
});

const fee: FeeInfo = {
    blockTime: 1565797979,
    blockHeight: 590093,
    minFee: 1,
    maxFee: 100,
    minPriorityFee: 0,
    levels: [{ label: 'normal', feePerUnit: '10', blocks: 1 }],
};

const intlMock = {
    formatMessage: (s: any) => s.defaultMessage,
};

// use mock from @suite-common/test-utils/__mocks__
type MockTrezorConnect = jest.Mocked<TrezorConnectPrivilegedAPI> & {
    setTestFixtures: (...args: any[]) => void;
    emitTestEvent: (event: string, data: any) => void;
};

const getTrezorConnectMock = () => {
    const pkg = require('@trezor/connect');

    return {
        ...pkg.default,
        setTestFixtures: pkg.setTestFixtures,
        emitTestEvent: pkg.emitTestEvent,
    } as MockTrezorConnect;
};

const setTrezorConnectFixtures = (f?: any) => {
    getTrezorConnectMock().setTestFixtures(f);
};

export const testMocks = {
    getWalletTransaction,
    getMessageSystemConfig,
    getGuideNode,
    getUtxo,
    fee,
    intlMock,
    getTrezorConnectMock,
    setTrezorConnectFixtures,
};
