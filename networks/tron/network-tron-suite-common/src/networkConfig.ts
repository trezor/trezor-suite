import { DeviceModelInternal } from '@trezor/device-utils';
import {
    DEFAULT_ACCOUNT_SYNC_INTERVAL,
    type Explorer,
    type SuiteCommonNetworkConfig,
    asDisplayOrderKey,
    asProtocol,
} from '@trezor/network-module-suite-common-types';
import { TRON_DECIMALS } from '@trezor/network-tron/constants';
import type { TronNetworkSymbol } from '@trezor/network-tron-types';

const syncIntervalBySymbol: Readonly<Record<TronNetworkSymbol, number>> = {
    trx: DEFAULT_ACCOUNT_SYNC_INTERVAL / 1.5,
    ttrx: DEFAULT_ACCOUNT_SYNC_INTERVAL,
};

const getExplorerUrls = (baseUrl: string): Explorer => ({
    base: baseUrl,
    tx: `${baseUrl}/transaction/`,
    address: `${baseUrl}/address/`,
    nft: `${baseUrl}/contract/`, // Should be trc721, trc1155 instead of contract.
    token: `${baseUrl}/contract/`, // Should be trc10, trc20 instead of contract.
    block: `${baseUrl}/block/`,
});

type NetworkConfig = SuiteCommonNetworkConfig & { readonly networkType: 'tron' };

export const networkConfigBySymbol = {
    trx: {
        color: '#ec002a',
        displayOrder: asDisplayOrderKey('aB'),
        protocols: [asProtocol('tron'), asProtocol('trx')],
        displaySymbol: 'TRX',
        name: 'Tron',
        networkType: 'tron',
        bip43Path: "m/44'/195'/0'/0/i",
        decimals: TRON_DECIMALS,
        testnet: false,
        features: ['tokens', 'coin-definitions', 'graph', 'nfts', 'staking'],
        explorer: getExplorerUrls('https://tronscan.org'),
        support: {
            [DeviceModelInternal.T2T1]: '2.11.0',
            [DeviceModelInternal.T2B1]: '2.11.0',
            [DeviceModelInternal.T3B1]: '2.11.0',
            [DeviceModelInternal.T3T1]: '2.11.0',
            [DeviceModelInternal.T3W1]: '2.11.0',
        },
        backendOptions: [{ type: 'blockbook' }],
        accountTypes: {
            ledger: {
                // ledger (live), #1 acc is same as Trezor, so it is skipped
                accountType: 'ledger',
                bip43Path: "m/44'/195'/i'/0/0",
                isDebugOnlyAccountType: true,
            },
        },
        coingeckoId: 'tron',
        tradeCryptoId: 'tron',
        nativeAssetCryptoId: 'tron',
        yieldXyzId: 'tron',
        caipId: 'tron:0x2b6653dc',
    },
    ttrx: {
        color: '#ec002a',
        displayOrder: asDisplayOrderKey('aR'),
        protocols: [asProtocol('ttrx')],
        displaySymbol: 'tTRX',
        name: 'Tron Nile',
        networkType: 'tron',
        bip43Path: "m/44'/195'/0'/0/i",
        decimals: TRON_DECIMALS,
        testnet: true,
        features: ['tokens', 'graph', 'nfts'],
        explorer: getExplorerUrls('https://nile.tronscan.org'),
        backendOptions: [{ type: 'blockbook' }],
        accountTypes: {},
        coingeckoId: undefined,
        tradeCryptoId: 'test-tron',
        yieldXyzId: null,
    },
} satisfies Readonly<Record<TronNetworkSymbol, NetworkConfig>>;

export const getNetworkConfig = (symbol: TronNetworkSymbol): SuiteCommonNetworkConfig =>
    networkConfigBySymbol[symbol];

export const getAccountSyncInterval = (symbol: TronNetworkSymbol): number =>
    syncIntervalBySymbol[symbol];
