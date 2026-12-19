import {
    type AccountInfo,
    type CoinInfo,
    type Device as DeviceMessage,
    type DiscoverAccountsProgress,
    type DiscoveryAccountInfoParams,
    ERRORS,
    UI_EVENTS,
    UI_REQUESTS,
    UI_RESPONSE,
    createUiEventMessage,
} from '@trezor/connect-common';

import DiscoverAccounts from './discoverAccounts';
import { calculateXPubHash } from './firmware/calculateXPubHash';
import type { MethodContext, MethodMessage } from '../core/AbstractMethod';
import { getCoinInfoOrThrow } from '../data/coinInfo';
import type { Device } from '../device/Device';
import { getSerializedPath } from '../utils/pathUtils';
import { createUiPromiseManager } from '../utils/uiPromiseManager';

jest.mock('../data/coinInfo', () => ({
    getCoinInfoOrThrow: jest.fn(),
}));

const HD_HARDENED = 0x80000000;

// The descriptor is the account index, taken from the last (account) level of the path.
const mockDevice = () =>
    ({
        getVersion: () => undefined,
        getCommands: () => ({
            getAccountDescriptor: (_coinInfo: CoinInfo, addressN: number[]) =>
                Promise.resolve({
                    descriptor: String((addressN.at(-1) ?? 0) % HD_HARDENED),
                }),
        }),
    }) as unknown as Device;

const mockCoinInfo = () => ({ type: 'bitcoin', shortcut: 'BTC' }) as CoinInfo;

const mockAccountInfo = (descriptor: string, isEmpty: boolean): AccountInfo => ({
    descriptor,
    balance: isEmpty ? '0' : '1000',
    availableBalance: isEmpty ? '0' : '1000',
    empty: isEmpty,
    history: { total: isEmpty ? 0 : 1, unconfirmed: 0 },
});

type DiscoverParams = {
    usedIndexes: number[];
    accountInfoFailingIndexes?: number[];
    // Indexes whose reads fail only with full details, like a failed UTXO fetch.
    detailsFailingIndexes?: number[];
    skip?: number;
};

const createMethod = (skip = 0) => {
    const method = new DiscoverAccounts({
        payload: {
            method: 'discoverAccounts',
            coins: [{ symbol: 'btc', known: [{ type: 'normal', skip }], knownOnly: true }],
        },
    });
    method.setDevice(mockDevice());

    return method;
};

// Answers the account info requests the way Suite does, with the response of getAccountInfo.
const discover = async ({
    usedIndexes,
    accountInfoFailingIndexes = [],
    detailsFailingIndexes = [],
    skip = 0,
}: DiscoverParams) => {
    jest.mocked(getCoinInfoOrThrow).mockReturnValue(mockCoinInfo());
    const uiPromises = createUiPromiseManager();
    const requests: DiscoveryAccountInfoParams[] = [];
    const discoveredAccounts: (
        { index: number; failed: true } | { index: number; empty: boolean }
    )[] = [];

    const sendCoreMessage: MethodContext['sendCoreMessage'] = message => {
        if (message.type === UI_EVENTS.BUNDLE_PROGRESS) {
            const { response }: { response: DiscoverAccountsProgress } = message.payload;
            discoveredAccounts.push(
                response.failed
                    ? { index: response.index, failed: true }
                    : { index: response.index, empty: response.empty },
            );
        }
        if (message.type !== UI_REQUESTS.REQUEST_DISCOVERY_ACCOUNT_INFO) return;

        const { descriptor, details } = message.payload;
        const index = Number(descriptor);
        const isFailing =
            accountInfoFailingIndexes.includes(index) ||
            (details !== 'basic' && detailsFailingIndexes.includes(index));
        requests.push(message.payload);
        uiPromises.resolve({
            type: UI_RESPONSE.RECEIVE_DISCOVERY_ACCOUNT_INFO,
            payload: isFailing
                ? { success: false, error: { message: 'Backend error', code: 'Backend_Error' } }
                : {
                      success: true,
                      payload: mockAccountInfo(descriptor, !usedIndexes.includes(index)),
                  },
            requestId: message.requestId,
        });
    };
    const result = await createMethod(skip).run({
        sendCoreMessage,
        createUiPromise: uiPromises.create,
    });

    return { result, discoveredAccounts, requests };
};

type EvmCoins = MethodMessage<'discoverAccounts'>['payload']['coins'];

type RunEvmDiscoveryParams = {
    coins: EvmCoins;
    used: string[];
    failed?: string[];
    failProbe?: boolean;
    device?: Device;
};

describe('EVM account discovery', () => {
    const runEvmDiscovery = async ({
        coins,
        used,
        failed = [],
        failProbe = false,
        device = mockDevice(),
    }: RunEvmDiscoveryParams) => {
        jest.mocked(getCoinInfoOrThrow).mockReturnValue({
            type: 'ethereum',
            shortcut: 'ETH',
        } as CoinInfo);
        const uiPromises = createUiPromiseManager();
        const results: DiscoverAccountsProgress[] = [];
        const method = new DiscoverAccounts({ payload: { method: 'discoverAccounts', coins } });
        method.setDevice(device);

        const counts = await method.run({
            createUiPromise: uiPromises.create,
            sendCoreMessage: message => {
                if (message.type === UI_EVENTS.BUNDLE_PROGRESS)
                    results.push(message.payload.response);
                if (message.type !== UI_REQUESTS.REQUEST_DISCOVERY_ACCOUNT_INFO) return;
                const { coin, descriptor } = message.payload;
                const key = `${coin}:${descriptor}`;
                uiPromises.resolve({
                    type: UI_RESPONSE.RECEIVE_DISCOVERY_ACCOUNT_INFO,
                    payload:
                        failed.includes(key) || (failProbe && message.payload.details === 'basic')
                            ? {
                                  success: false,
                                  error: { message: 'Backend error', code: 'Backend_Error' },
                              }
                            : {
                                  success: true,
                                  payload: mockAccountInfo(descriptor, !used.includes(key)),
                              },
                    requestId: message.requestId,
                });
            },
        });

        return { counts, results };
    };

    const discoverEvm = (
        used: string[],
        failed: string[] = [],
        ethereumSkip = 0,
        failProbe = false,
    ) => {
        const minAddressIndex = { normal: ethereumSkip ? ethereumSkip - 1 : null };

        return runEvmDiscovery({
            used,
            failed,
            failProbe,
            coins: [
                {
                    symbol: 'eth',
                    knownOnly: true,
                    known: [{ type: 'normal', skip: ethereumSkip }],
                    minAddressIndex,
                },
                {
                    symbol: 'base',
                    knownOnly: true,
                    known: [{ type: 'normal', skip: 0 }],
                    minAddressIndex,
                },
            ],
        });
    };

    it.each([true, false])(
        'tracks each derivation independently when Arc comes first: %s',
        async arcFirst => {
            const coins: EvmCoins = [
                { symbol: 'arc', minAddressIndex: { normal: null, ledger: null, legacy: null } },
                {
                    symbol: 'eth',
                    minAddressIndex: { normal: null, ledger: 1, legacy: 0 },
                    known: [{ type: 'ledger', skip: 2 }],
                },
            ];
            const paths: string[] = [];
            const getAccountDescriptor = (_coinInfo: CoinInfo, addressN: number[]) => {
                const descriptor = getSerializedPath(addressN);
                paths.push(descriptor);

                return Promise.resolve({ descriptor });
            };
            const { results } = await runEvmDiscovery({
                coins: arcFirst ? coins : coins.toReversed(),
                used: ["arc:m/44'/60'/3'/0/0", "eth:m/44'/60'/0'/1"],
                device: {
                    ...mockDevice(),
                    getCommands: () => ({ getAccountDescriptor }),
                } as unknown as Device,
            });

            for (const symbol of ['arc', 'eth']) {
                const accounts = results.filter(result => result.symbol === symbol);
                expect(accounts.filter(account => account.type === 'normal')).toMatchObject([
                    { index: 0, last: true },
                ]);
                expect(accounts.filter(account => account.type === 'legacy')).toMatchObject([
                    { index: 0, path: "m/44'/60'/0'/0", last: false },
                    { index: 1, path: "m/44'/60'/0'/1", last: false },
                    { index: 2, path: "m/44'/60'/0'/2", last: true },
                ]);
                expect(accounts.filter(account => account.type === 'ledger')).toMatchObject(
                    [
                        { index: 0, path: "m/44'/60'/1'/0/0", last: false },
                        { index: 1, path: "m/44'/60'/2'/0/0", last: false },
                        { index: 2, path: "m/44'/60'/3'/0/0", last: false },
                        { index: 3, path: "m/44'/60'/4'/0/0", last: true },
                    ].slice(symbol === 'eth' ? 2 : 0),
                );
            }

            // Include each group's one-address lookahead, shared by both networks.
            expect(paths).toHaveLength(11);
            expect(new Set(paths).size).toBe(paths.length);
        },
    );

    it('keeps a manually added first Ledger address visible and offsets failed paths', async () => {
        const { results } = await runEvmDiscovery({
            used: [],
            failed: ['base:0'],
            coins: [
                {
                    symbol: 'base',
                    knownOnly: true,
                    known: [{ type: 'ledger', skip: 0 }],
                    minAddressIndex: { ledger: null },
                },
                {
                    symbol: 'eth',
                    knownOnly: true,
                    known: [{ type: 'ledger', skip: 0 }],
                    minAddressIndex: { ledger: 0 },
                },
            ],
        });

        expect(results).toMatchObject([
            { symbol: 'base', index: 0, failed: true, path: "m/44'/60'/1'/0/0" },
            { symbol: 'eth', index: 0, last: false },
            { symbol: 'eth', index: 1, last: true },
        ]);
    });

    it('keeps independent discovery on the original derivations', async () => {
        const { results } = await runEvmDiscovery({
            coins: [{ symbol: 'arc' }, { symbol: 'base' }],
            used: [],
        });

        expect(results.filter(account => account.symbol === 'arc')).toMatchObject([
            { type: 'normal' },
        ]);
        expect(
            results
                .filter(account => account.symbol === 'base')
                .map(account => account.type)
                .toSorted(),
        ).toEqual(['ledger', 'normal']);
    });

    it('accepts already discovered Ledger and Legacy accounts when resuming another type', async () => {
        const { results } = await runEvmDiscovery({
            coins: [
                {
                    symbol: 'arc',
                    knownOnly: true,
                    known: [{ type: 'ledger' }, { type: 'legacy' }, { type: 'normal', skip: 1 }],
                },
            ],
            used: [],
        });

        expect(results).toMatchObject([{ symbol: 'arc', type: 'normal', index: 1, last: true }]);
    });

    it('follows activity across networks and a shared empty address', async () => {
        const { counts, results } = await discoverEvm(['eth:0', 'base:2', 'eth:3']);

        expect(counts).toEqual({ empty: 7, nonempty: 3, failed: 0 });
        for (const symbol of ['eth', 'base']) {
            expect(results.filter(result => result.symbol === symbol)).toMatchObject([
                { index: 0, descriptor: '0', last: false },
                { index: 1, descriptor: '1', last: false },
                { index: 2, descriptor: '2', last: false },
                { index: 3, descriptor: '3', last: false },
                { index: 4, descriptor: '4', last: true },
            ]);
        }
    });

    it('keeps already added empty addresses visible on a newly enabled network', async () => {
        const { results } = await discoverEvm([], [], 2);

        expect(results.filter(result => result.symbol === 'base')).toMatchObject([
            { index: 0, last: false },
            { index: 1, last: false },
            { index: 2, last: true },
        ]);
        expect(results.filter(result => result.symbol === 'eth')).toMatchObject([
            { index: 2, last: true },
        ]);
    });

    it('ends a shared gap when basic lookahead fails but full reads are empty', async () => {
        const { counts, results } = await discoverEvm([], [], 0, true);

        expect(counts).toEqual({ failed: 0, nonempty: 0, empty: 2 });
        expect(results).toHaveLength(2);
    });

    it('keeps the first empty address hidden when a network fails both lookahead reads', async () => {
        const { results } = await discoverEvm(['eth:0'], ['base:2']);

        expect(results.filter(result => result.index === 1)).toMatchObject([
            { symbol: 'eth', last: true },
            { symbol: 'base', last: true },
        ]);
        expect(results).toHaveLength(4);
    });

    it('keeps reading a working network when a sibling fails during lookahead', async () => {
        const { counts, results } = await discoverEvm(['base:1'], ['eth:1']);

        expect(counts).toEqual({ failed: 1, nonempty: 1, empty: 3 });
        expect(results).toContainEqual(
            expect.objectContaining({ symbol: 'eth', index: 1, failed: true }),
        );
        expect(results).toContainEqual(
            expect.objectContaining({ symbol: 'base', index: 1, empty: false }),
        );
    });
});

describe('DiscoverAccounts', () => {
    it('stops at the first empty account when the next one is empty too', async () => {
        const { result, discoveredAccounts } = await discover({ usedIndexes: [0, 3] });

        expect(discoveredAccounts).toEqual([
            { index: 0, empty: false },
            { index: 1, empty: true },
        ]);
        expect(result).toEqual({ empty: 1, nonempty: 1, failed: 0 });
    });

    it('continues past a single empty account followed by a used one', async () => {
        const { result, discoveredAccounts } = await discover({ usedIndexes: [0, 2, 4] });

        expect(discoveredAccounts).toEqual([
            { index: 0, empty: false },
            { index: 1, empty: true },
            { index: 2, empty: false },
            { index: 3, empty: true },
            { index: 4, empty: false },
            { index: 5, empty: true },
        ]);
        expect(result).toEqual({ empty: 3, nonempty: 3, failed: 0 });
    });

    it('continues past an empty first account followed by a used one', async () => {
        const { discoveredAccounts } = await discover({ usedIndexes: [1] });

        expect(discoveredAccounts).toEqual([
            { index: 0, empty: true },
            { index: 1, empty: false },
            { index: 2, empty: true },
        ]);
    });

    it('counts only the accounts from the skipped index on', async () => {
        const { result, discoveredAccounts } = await discover({ usedIndexes: [2, 4], skip: 2 });

        expect(discoveredAccounts).toEqual([
            { index: 2, empty: false },
            { index: 3, empty: true },
            { index: 4, empty: false },
            { index: 5, empty: true },
        ]);
        expect(result).toEqual({ empty: 2, nonempty: 2, failed: 0 });
    });

    it('counts a failed account as neither empty nor nonempty', async () => {
        const { result, discoveredAccounts } = await discover({
            usedIndexes: [0, 2],
            detailsFailingIndexes: [2],
        });

        expect(discoveredAccounts).toEqual([
            { index: 0, empty: false },
            { index: 1, empty: true },
            { index: 2, failed: true },
        ]);
        expect(result).toEqual({ empty: 1, nonempty: 1, failed: 1 });
    });

    it('ends at the empty account when looking past it fails', async () => {
        const { result, discoveredAccounts } = await discover({
            usedIndexes: [0, 2],
            accountInfoFailingIndexes: [2],
        });

        expect(discoveredAccounts).toEqual([
            { index: 0, empty: false },
            { index: 1, empty: true },
        ]);
        expect(result).toEqual({ empty: 1, nonempty: 1, failed: 0 });
    });

    it('counts nothing but a failed account when the backend cannot be reached', async () => {
        const { result, discoveredAccounts } = await discover({
            usedIndexes: [],
            accountInfoFailingIndexes: [0, 1],
        });

        expect(discoveredAccounts).toEqual([{ index: 0, failed: true }]);
        expect(result).toEqual({ empty: 0, nonempty: 0, failed: 1 });
    });

    it('asks to read each account, and only the basic details of the one after an empty account', async () => {
        const { requests } = await discover({ usedIndexes: [] });

        expect(requests).toEqual([
            { coin: 'btc', descriptor: '0' },
            { coin: 'btc', descriptor: '1', details: 'basic' },
        ]);
    });
});

const deviceMessage = { id: 'device-id' } as DeviceMessage;

const btcPath = "m/84'/0'/0'";
const btcXpub = 'xpub-of-the-created-wallet';
const btcXpubHash = calculateXPubHash(btcXpub);
const btcOtherXpub = 'xpub-of-another-wallet';

// Public test wallets only: the all seed (12 words) and a freshly generated wallet.
const ethPath = "m/44'/60'/0'";
const ethXpub =
    'xpub6CNFa58kEQJu2hwMVoofpDEKVVSg6gfwqBqE2zHAianaUnQkrJzJJ42iLDp7Dmg2aP88qCKoFZ4jidk3tECdQuF4567NGHDfe7iBRwHxgke';
const ethXpubHash = calculateXPubHash(ethXpub);
const ethOtherXpub =
    'xpub6CCPjB9QJw1E5uassF86FXh3icKkjZ4iAWXsipnd49UawAc4i3Q5dGLmCuLm1AJcStfKsrWtcB1Mr3FM4D7K6DZynQKy9K3kq9TCrXfwVd3';
const ethAddressesByPath: Record<string, string> = {
    "m/44'/60'/0'/0/0": '0x73d0385F4d8E00C5e6504C6030F47BF6212736A8',
    "m/44'/60'/0'/0/1": '0xFA01a39f8Abaeb660c3137f14A310d0b414b2A15',
    "m/44'/60'/0'/1": '0x37aD67ebb8537a4788428Eda028F7Da8622E03af',
    "m/44'/60'/1'/0/0": '0x0000000000000000000000000000000000000001', // not checkable, any address
};
const ethOtherAddress = '0xB4875373F5D4B0646296DFbd501F737189E95807';

it('uses one xpub for normal and legacy addresses and follows the longest EVM history', async () => {
    jest.mocked(getCoinInfoOrThrow).mockReturnValue({
        type: 'ethereum',
        shortcut: 'ETH',
    } as CoinInfo);
    const method = new DiscoverAccounts({
        payload: {
            method: 'discoverAccounts',
            coins: [
                {
                    symbol: 'eth',
                    knownOnly: true,
                    known: [
                        { type: 'normal', skip: 0 },
                        { type: 'legacy', skip: 0 },
                    ],
                    minAddressIndex: { normal: null, legacy: null },
                },
                {
                    symbol: 'base',
                    knownOnly: true,
                    known: [{ type: 'normal', skip: 0 }],
                    minAddressIndex: { normal: null, legacy: null },
                },
            ],
        },
    });
    const getPublicKey = jest.fn().mockResolvedValue({ xpub: ethXpub });
    const getAccountDescriptor = jest.fn();
    method.setDevice({
        ...mockDevice(),
        features: { capabilities: ['Capability_Ethereum'] },
        atLeast: () => true,
        getCommands: () => ({ getPublicKey, getAccountDescriptor }),
    } as unknown as Device);

    const uiPromises = createUiPromiseManager();
    const ethereum: string[] = [];
    const base: string[] = [];
    const legacy: string[] = [];
    const legacyAddresses = [
        '0x1ec5C1854e3E9F1674c34D6C2Be1bf13DFc0Fd8F',
        ethAddressesByPath[`${ethPath}/1`],
    ];
    const counts = await method.run({
        createUiPromise: uiPromises.create,
        sendCoreMessage: message => {
            if (message.type !== UI_REQUESTS.REQUEST_DISCOVERY_ACCOUNT_INFO) return;
            const { coin, descriptor } = message.payload;
            const isLegacy = legacyAddresses.includes(descriptor);
            const network = coin === 'base' ? base : ethereum;
            const addresses = isLegacy ? legacy : network;
            addresses.push(descriptor);

            // Ethereum uses the first three addresses, Base the first twenty and Legacy none.
            const empty = isLegacy || network.length > (coin === 'base' ? 20 : 3);
            uiPromises.resolve({
                type: UI_RESPONSE.RECEIVE_DISCOVERY_ACCOUNT_INFO,
                payload: { success: true, payload: mockAccountInfo(descriptor, empty) },
                requestId: message.requestId,
            });
        },
    });

    expect(getPublicKey).toHaveBeenCalledTimes(1);
    expect(getPublicKey).toHaveBeenCalledWith({
        address_n: [HD_HARDENED + 44, HD_HARDENED + 60, HD_HARDENED],
    });
    expect(getAccountDescriptor).not.toHaveBeenCalled();
    expect(counts).toEqual({ failed: 0, nonempty: 23, empty: 20 });
    expect(legacy).toEqual(legacyAddresses);
    expect(ethereum).toEqual(base);
    // Both networks read the first empty address and probe one more.
    expect(new Set(base).size).toBe(22);
    expect(base.slice(0, 2)).toEqual([
        ethAddressesByPath[`${ethPath}/0/0`],
        ethAddressesByPath[`${ethPath}/0/1`],
    ]);
});

const defaultXpubHashes = { [btcPath]: btcXpubHash, [ethPath]: ethXpubHash };

type CreateEntropyCheckMethodParams = {
    xpubHashes?: Record<string, string>;
    passphraseProtection?: boolean;
    useEmptyPassphrase?: boolean;
    getPublicKey?: () => Promise<{ xpub: string }>;
    ethAddresses?: Record<string, string>;
};

// The bitcoin check takes the xpub from the descriptor, the Ethereum check gets it from the device.
const createEntropyCheckMethod = ({
    xpubHashes = defaultXpubHashes,
    passphraseProtection = false,
    useEmptyPassphrase = false,
    getPublicKey = () => Promise.resolve({ xpub: ethXpub }), // only used for Ethereum.
    ethAddresses = ethAddressesByPath,
}: CreateEntropyCheckMethodParams = {}) => {
    const method = new DiscoverAccounts({
        payload: {
            method: 'discoverAccounts',
            coins: [],
            entropyCheckResult: { success: true, xpubHashes },
            device: { useEmptyPassphrase },
        },
    });
    const getPublicKeyMock = jest.fn(getPublicKey);
    const getAccountDescriptor = jest.fn((_coinInfo: CoinInfo, addressN: number[]) =>
        Promise.resolve({ descriptor: ethAddresses[getSerializedPath(addressN)] }),
    );
    const device = {
        features: {
            passphrase_protection: passphraseProtection,
            capabilities: ['Capability_Ethereum'],
        },
        atLeast: () => true,
        toMessageObject: () => deviceMessage,
        getCommands: () => ({
            getPublicKey: getPublicKeyMock,
            getAccountDescriptor,
        }),
    } as unknown as Device;
    method.setDevice(device);

    const checkBtcXpub = (xpub: string | undefined, path = btcPath) => {
        const sendCoreMessage = jest.fn();
        method['checkBitcoinEntropy']({ xpub, path, sendCoreMessage });

        return sendCoreMessage;
    };

    const ethereumCoinInfo = { type: 'ethereum', shortcut: 'ETH' } as CoinInfo;
    const discoverEthPath = async (bip43PathTemplate: string, index = 0) => {
        const sendCoreMessage = jest.fn();
        await method['getDescriptor']({
            coinInfo: ethereumCoinInfo,
            bip43PathTemplate,
            derivationType: undefined,
            index,
            sendCoreMessage,
        });

        return sendCoreMessage;
    };

    return { checkBtcXpub, discoverEthPath, getPublicKeyMock, getAccountDescriptor };
};

const entropyCheckEvent = (success: boolean, accountPath: string) =>
    createUiEventMessage(UI_EVENTS.DISCOVERY_ENTROPY_CHECK, {
        device: deviceMessage,
        success,
        path: accountPath,
    });

describe('Discovery Entropy Check within DiscoverAccounts', () => {
    describe('Bitcoin', () => {
        it('emits success when the xpub matches the known hash', () => {
            const sendCoreMessage = createEntropyCheckMethod().checkBtcXpub(btcXpub);

            expect(sendCoreMessage).toHaveBeenCalledWith(entropyCheckEvent(true, btcPath));
        });

        it('emits failure without throwing when the xpub does not match the known hash', () => {
            const sendCoreMessage = createEntropyCheckMethod().checkBtcXpub(btcOtherXpub);

            expect(sendCoreMessage).toHaveBeenCalledWith(entropyCheckEvent(false, btcPath));
        });

        it('emits nothing when there is no known hash for the path', () => {
            const sendCoreMessage = createEntropyCheckMethod().checkBtcXpub(btcXpub, "m/44'/0'/0'");

            expect(sendCoreMessage).not.toHaveBeenCalled();
        });

        it('emits nothing for accounts without xpub', () => {
            const sendCoreMessage = createEntropyCheckMethod().checkBtcXpub(undefined);

            expect(sendCoreMessage).not.toHaveBeenCalled();
        });

        it('emits nothing for passphrase wallets', () => {
            const sendCoreMessage = createEntropyCheckMethod({
                passphraseProtection: true,
            }).checkBtcXpub(btcOtherXpub);

            expect(sendCoreMessage).not.toHaveBeenCalled();
        });

        it('checks the standard wallet even when passphrase protection is enabled', () => {
            const sendCoreMessage = createEntropyCheckMethod({
                passphraseProtection: true,
                useEmptyPassphrase: true,
            }).checkBtcXpub(btcXpub);

            expect(sendCoreMessage).toHaveBeenCalledWith(entropyCheckEvent(true, btcPath));
        });
    });
    describe('Ethereum', () => {
        it.each([
            ['normal', "m/44'/60'/0'/0/i", "m/44'/60'/0'/0/1"],
            ['legacy', "m/44'/60'/0'/i", "m/44'/60'/0'/1"],
        ])(
            'emits success when the %s account address matches the xpub',
            async (_type, template, accountPath) => {
                const { discoverEthPath } = createEntropyCheckMethod();
                const sendCoreMessage = await discoverEthPath(template, 1);

                expect(sendCoreMessage).toHaveBeenCalledWith(entropyCheckEvent(true, accountPath));
            },
        );

        it('emits failure when the device returns an address of another wallet', async () => {
            const { discoverEthPath } = createEntropyCheckMethod({
                ethAddresses: { "m/44'/60'/0'/0/0": ethOtherAddress },
            });
            const sendCoreMessage = await discoverEthPath("m/44'/60'/0'/0/i");

            expect(sendCoreMessage).toHaveBeenCalledWith(
                entropyCheckEvent(false, "m/44'/60'/0'/0/0"),
            );
        });

        it('emits failure when the xpub does not match the known hash', async () => {
            const { discoverEthPath } = createEntropyCheckMethod({
                getPublicKey: () => Promise.resolve({ xpub: ethOtherXpub }),
            });
            const sendCoreMessage = await discoverEthPath("m/44'/60'/0'/0/i");

            expect(sendCoreMessage).toHaveBeenCalledWith(
                entropyCheckEvent(false, "m/44'/60'/0'/0/0"),
            );
        });

        it('emits failure when the device refuses to give the xpub', async () => {
            const { discoverEthPath } = createEntropyCheckMethod({
                getPublicKey: () =>
                    Promise.reject(new ERRORS.TrezorError('Failure_ActionCancelled', 'Cancelled')),
            });
            const sendCoreMessage = await discoverEthPath("m/44'/60'/0'/0/i");

            expect(sendCoreMessage).toHaveBeenCalledWith(
                entropyCheckEvent(false, "m/44'/60'/0'/0/0"),
            );
        });

        it('emits failure when the device replies with an unexpected message type', async () => {
            const { discoverEthPath } = createEntropyCheckMethod({
                getPublicKey: () =>
                    Promise.reject(
                        ERRORS.TypedError('Runtime', 'assertType: Response of unexpected type'),
                    ),
            });
            const sendCoreMessage = await discoverEthPath("m/44'/60'/0'/0/i");

            expect(sendCoreMessage).toHaveBeenCalledWith(
                entropyCheckEvent(false, "m/44'/60'/0'/0/0"),
            );
        });

        it('emits failure when the device returns a malformed xpub', async () => {
            const { discoverEthPath } = createEntropyCheckMethod({
                getPublicKey: () => Promise.resolve({ xpub: 'not-an-xpub' }),
            });
            const sendCoreMessage = await discoverEthPath("m/44'/60'/0'/0/i");

            expect(sendCoreMessage).toHaveBeenCalledWith(
                entropyCheckEvent(false, "m/44'/60'/0'/0/0"),
            );
        });

        it('emits nothing on a transport error without device interaction', async () => {
            const { discoverEthPath } = createEntropyCheckMethod({
                getPublicKey: () =>
                    Promise.reject(new ERRORS.TransportError('other call in progress')),
            });
            const sendCoreMessage = await discoverEthPath("m/44'/60'/0'/0/i");

            expect(sendCoreMessage).not.toHaveBeenCalled();
        });

        it('emits nothing and gets no xpub for ledger accounts', async () => {
            const { discoverEthPath, getPublicKeyMock } = createEntropyCheckMethod();
            const sendCoreMessage = await discoverEthPath("m/44'/60'/i'/0/0", 1);

            expect(sendCoreMessage).not.toHaveBeenCalled();
            expect(getPublicKeyMock).not.toHaveBeenCalled();
        });

        it('uses the xpub without emitting a check when there is no known Ethereum hash', async () => {
            const { discoverEthPath, getPublicKeyMock } = createEntropyCheckMethod({
                xpubHashes: { [btcPath]: btcXpubHash },
            });
            const sendCoreMessage = await discoverEthPath("m/44'/60'/0'/0/i");

            expect(sendCoreMessage).not.toHaveBeenCalled();
            expect(getPublicKeyMock).toHaveBeenCalledTimes(1);
        });

        it('falls back to device addresses if the firmware cannot export the xpub', async () => {
            const { discoverEthPath, getPublicKeyMock, getAccountDescriptor } =
                createEntropyCheckMethod({
                    xpubHashes: {},
                    getPublicKey: () =>
                        Promise.reject(
                            new ERRORS.TrezorError('Failure_DataError', 'Unsupported path'),
                        ),
                });

            await discoverEthPath("m/44'/60'/0'/0/i", 0);
            await discoverEthPath("m/44'/60'/0'/0/i", 1);

            expect(getPublicKeyMock).toHaveBeenCalledTimes(1);
            expect(getAccountDescriptor).toHaveBeenCalledTimes(2);
        });

        it('does not request device addresses after a cancelled xpub export', async () => {
            const cancelled = new ERRORS.TrezorError('Failure_ActionCancelled', 'Cancelled');
            const { discoverEthPath, getAccountDescriptor } = createEntropyCheckMethod({
                xpubHashes: {},
                getPublicKey: () => Promise.reject(cancelled),
            });

            await expect(discoverEthPath("m/44'/60'/0'/0/i")).rejects.toBe(cancelled);
            expect(getAccountDescriptor).not.toHaveBeenCalled();
        });

        it('emits nothing for passphrase wallets', async () => {
            const { discoverEthPath } = createEntropyCheckMethod({ passphraseProtection: true });
            const sendCoreMessage = await discoverEthPath("m/44'/60'/0'/0/i");

            expect(sendCoreMessage).not.toHaveBeenCalled();
        });

        it('gets the xpub only once per discovery', async () => {
            const { discoverEthPath, getPublicKeyMock } = createEntropyCheckMethod();
            await discoverEthPath("m/44'/60'/0'/0/i", 0);
            await discoverEthPath("m/44'/60'/0'/0/i", 1);
            await discoverEthPath("m/44'/60'/0'/i", 1);

            expect(getPublicKeyMock).toHaveBeenCalledTimes(1);
        });
    });
});
