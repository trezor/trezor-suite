import { type CryptoId } from 'invity-api';

import { type AccountAsset } from '@suite/account';
import { toTokenAddress } from '@suite-common/tokens';
import {
    type Account,
    type RatesByKey,
    asBaseCurrencyAmount,
    asTimestamp,
} from '@suite-common/wallet-types';
import { mockAccountToken, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import {
    type BuildGroupedAssetOptionsParams,
    buildGroupedAssetOptions,
} from './buildGroupedAssetOptions';

const ETH_CRYPTO_ID = 'ethereum' as CryptoId;
const USDT_CONTRACT = toTokenAddress('0xdac17f958d2ee523a2206206994597c13d831ec7');
const USDT_CRYPTO_ID = `ethereum--${USDT_CONTRACT}` as CryptoId;

const createEthAccount = (descriptor: string, formattedBalance: string): Account =>
    mockWalletAccount({
        symbol: asNetworkSymbol('eth'),
        descriptor: asAccountDescriptor(descriptor),
        balance: formattedBalance,
        formattedBalance,
    });

const native = { type: 'native' } as const;
const createTokenAsset = (fiatValue: number | null = 20): AccountAsset => ({
    type: 'token',
    token: {
        ...mockAccountToken({ symbol: 'USDT', contract: USDT_CONTRACT, balance: '20' }),
        fiatValue: fiatValue === null ? null : new BigNumber(fiatValue),
    },
});

const ethRates: RatesByKey = {
    [getFiatRateKey(asNetworkSymbol('eth'), 'usd')]: {
        rate: 2_000,
        lastTickerTimestamp: asTimestamp(1_000_000),
        lastSuccessfulFetchTimestamp: asTimestamp(1_000_000),
        isLoading: false,
        error: null,
        ticker: { symbol: asNetworkSymbol('eth') },
    },
};

const buildOptions = (params: Partial<BuildGroupedAssetOptionsParams>) =>
    buildGroupedAssetOptions({
        accountAssets: [],
        tradableCryptoIds: new Set([ETH_CRYPTO_ID, USDT_CRYPTO_ID]),
        threshold: asBaseCurrencyAmount(new BigNumber('0.1')),
        fiatRates: ethRates,
        baseCurrencyCode: 'usd',
        ...params,
    });

describe('buildGroupedAssetOptions', () => {
    it('keeps a tradable account and its tradable token in the regular list', () => {
        const account = createEthAccount('richEthAccount', '1');
        const assets = [native, createTokenAsset()];

        expect(buildOptions({ accountAssets: [{ account, assets }] })).toEqual([
            { account, assets, groups: [] },
        ]);
    });

    it('moves a dust native coin into the low-balance group', () => {
        const account = createEthAccount('dustEthAccount', '0.00000001');
        const token = createTokenAsset();

        expect(
            buildOptions({ accountAssets: [{ account, assets: [native, token] }] }),
        ).toMatchObject([
            {
                account,
                assets: [token],
                groups: [{ key: 'low-balance', assets: [native] }],
            },
        ]);
    });

    it('moves a non-sellable native coin into the non-tradable group regardless of its balance', () => {
        const account = createEthAccount('richEthAccount', '1');

        expect(
            buildOptions({
                accountAssets: [{ account, assets: [native] }],
                tradableCryptoIds: new Set([USDT_CRYPTO_ID]),
            }),
        ).toMatchObject([
            {
                account,
                assets: [],
                groups: [
                    {
                        key: 'non-tradable',
                        assets: [native],
                        isDisabled: true,
                    },
                ],
            },
        ]);
    });

    it('keeps a token without a fiat rate in the regular list', () => {
        const account = createEthAccount('richEthAccount', '1');
        const assets = [createTokenAsset(null)];

        expect(buildOptions({ accountAssets: [{ account, assets }] })).toEqual([
            { account, assets, groups: [] },
        ]);
    });

    it('keeps a native coin without a fiat rate in the regular list', () => {
        const account = createEthAccount('dustEthAccount', '0.00000001');
        expect(
            buildOptions({ accountAssets: [{ account, assets: [native] }], fiatRates: {} }),
        ).toEqual([{ account, assets: [native], groups: [] }]);
    });

    it('puts both groups of an account holding only dust and non-sellable assets in one card', () => {
        const account = createEthAccount('dustEthAccount', '0.00000001');
        const token = createTokenAsset();

        expect(
            buildOptions({
                accountAssets: [{ account, assets: [native, token] }],
                tradableCryptoIds: new Set([ETH_CRYPTO_ID]),
            }),
        ).toMatchObject([
            {
                account,
                assets: [],
                groups: [
                    { key: 'low-balance', assets: [native] },
                    { key: 'non-tradable', assets: [token], isDisabled: true },
                ],
            },
        ]);
    });

    it('groups each account separately and keeps the incoming account order', () => {
        const firstAccount = createEthAccount('firstEthAccount', '1');
        const secondAccount = createEthAccount('secondEthAccount', '0.00000001');
        const accountAssets = [
            { account: firstAccount, assets: [native] },
            { account: secondAccount, assets: [native] },
        ];

        expect(buildOptions({ accountAssets })).toMatchObject([
            { account: firstAccount, assets: [native], groups: [] },
            {
                account: secondAccount,
                assets: [],
                groups: [{ key: 'low-balance', assets: [native] }],
            },
        ]);
    });
});
