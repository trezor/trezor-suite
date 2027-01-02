import { asNetworkSymbol } from '@trezor/network-module-types';

import { type Route } from './route';
import {
    getAppWithParams,
    getPrefixedURL,
    getRoute,
    getRouteHash,
    isTradingRoute,
    resolvePageName,
    stripPrefixedURL,
} from './router';
import type { RouteParams } from './routes';

const ethSymbol = asNetworkSymbol('eth');
const btcSymbol = asNetworkSymbol('btc');

const OLD_ENV = { ...process.env };

describe('router', () => {
    afterEach(() => {
        process.env = OLD_ENV;
    });

    describe('getPrefixedURL', () => {
        it('should return url not prefixed since ASSET_PREFIX is not set', () => {
            process.env.ASSET_PREFIX = '';
            expect(getPrefixedURL('/accounts')).toEqual(`/accounts`);
        });
        it('should return url prefixed with ASSET_PREFIX env variable', () => {
            const prefix = '/test/asset/prefix';
            process.env.ASSET_PREFIX = prefix;
            expect(getPrefixedURL('/accounts')).toEqual(`${prefix}/accounts`);
            expect(getPrefixedURL(`${prefix}/accounts`)).toEqual(`${prefix}/accounts`);
            expect(getPrefixedURL('/suite-web/accounts/receive/#/btc/0')).toEqual(
                `${prefix}/suite-web/accounts/receive/#/btc/0`,
            );
        });
    });

    describe('getRoute', () => {
        it('should return the route for given name', () => {
            const test = (name: Route['name'], params?: RouteParams) => {
                const route = getRoute(name);
                const hash = getRouteHash(route, params);

                return `${route?.pattern ?? '/'}${hash}`;
            };

            // @ts-expect-error: invalid params
            expect(test('unknown-route')).toEqual('/');
            expect(test('wallet-index')).toEqual('/accounts');
            expect(
                test('earn-yield-deposit', {
                    symbol: ethSymbol,
                    accountIndex: 0,
                    accountType: 'normal',
                    vaultAddress: '0xvault',
                }),
            ).toEqual('/earn/yield/deposit#/eth/0/normal/0xvault');
            expect(
                test('earn-yield-withdraw', {
                    symbol: ethSymbol,
                    accountIndex: 0,
                    accountType: 'normal',
                    vaultAddress: '0xvault',
                }),
            ).toEqual('/earn/yield/withdraw#/eth/0/normal/0xvault');
            expect(
                test('earn-yield-vault', {
                    symbol: ethSymbol,
                    accountIndex: 0,
                    accountType: 'normal',
                    vaultAddress: '0xvault',
                }),
            ).toEqual('/earn/yield/vault#/eth/0/normal/0xvault');
            expect(
                test('earn-staking-position', {
                    symbol: ethSymbol,
                    accountIndex: 0,
                    accountType: 'normal',
                    productId: 'eth:eth:everstake:pooled',
                }),
            ).toEqual('/earn/staking#/eth/0/normal/eth:eth:everstake:pooled');
            expect(
                test('earn-yield-claim', {
                    symbol: ethSymbol,
                    accountIndex: 0,
                    accountType: 'normal',
                }),
            ).toEqual('/earn/yield/claim#/eth/0/normal');
            // tests below with intentionally mixed # params
            expect(
                test('wallet-index', {
                    symbol: btcSymbol,
                    accountIndex: 0,
                    accountType: 'legacy',
                }),
            ).toEqual('/accounts#/btc/0/legacy');
            expect(
                test('wallet-index', {
                    accountIndex: 0,
                    accountType: 'segwit',
                    symbol: btcSymbol,
                }),
            ).toEqual('/accounts#/btc/0/segwit');
            expect(
                test('wallet-index', {
                    accountType: 'normal',
                    symbol: btcSymbol,
                    accountIndex: 0,
                }),
            ).toEqual('/accounts#/btc/0/normal');
            expect(
                test('wallet-index', {
                    accountIndex: 1,
                    symbol: btcSymbol,
                }),
            ).toEqual('/accounts#/btc/1');
            // route shouldn't have params
            expect(
                test('onboarding-index', {
                    symbol: btcSymbol,
                }),
            ).toEqual('/onboarding');
        });
    });

    describe('stripPrefixedUrl', () => {
        it('should strip prefix from the URL', () => {
            const prefix = '/test/asset/prefix';
            process.env.ASSET_PREFIX = prefix;
            expect(stripPrefixedURL(`${prefix}/accounts/send/#/btc/0`)).toEqual(
                `/accounts/send/#/btc/0`,
            );
            process.env.ASSET_PREFIX = '';
            expect(stripPrefixedURL(`${prefix}/accounts/send/#/btc/0`)).toEqual(
                `${prefix}/accounts/send/#/btc/0`,
            );
        });
    });

    describe('getAppWithParams', () => {
        it('asset params validation', () => {
            const route = getRoute('suite-asset');

            expect(getAppWithParams({ pathname: '/asset', hash: '#/btc' })).toEqual({
                app: 'dashboard',
                params: { symbol: 'btc' },
                route,
            });
            expect(
                getAppWithParams({
                    pathname: '/asset',
                    hash: '#/eth/0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
                }),
            ).toEqual({
                app: 'dashboard',
                params: {
                    symbol: 'eth',
                    contractAddress: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
                },
                route,
            });
            expect(getAppWithParams({ pathname: '/asset', hash: '#/btc-invalid' }).params).toBe(
                undefined,
            );
            expect(getAppWithParams({ pathname: '/asset', hash: '' }).params).toBe(undefined);
        });

        it('resolves the Refer a Friend page without wallet parameters', () => {
            expect(getAppWithParams({ pathname: '/refer-a-friend' })).toEqual({
                app: 'refer-a-friend',
                route: {
                    name: 'suite-refer-a-friend',
                    pattern: '/refer-a-friend',
                    app: 'refer-a-friend',
                },
                params: undefined,
            });
        });

        it('resolves the Earn positions page without wallet parameters', () => {
            expect(getAppWithParams({ pathname: '/earn/positions' })).toEqual({
                app: 'earn',
                route: {
                    name: 'earn-positions',
                    pattern: '/earn/positions',
                    app: 'earn',
                },
                params: undefined,
            });
        });

        it('wallet params validation', () => {
            const resp = {
                app: 'wallet',
                params: {
                    symbol: 'btc',
                    accountIndex: 0,
                    accountType: 'normal',
                },
                route: getRoute('wallet-index'),
            };
            expect(getAppWithParams({ pathname: '/accounts', hash: '#/btc/0/normal' })).toEqual(
                resp,
            );
            expect(getAppWithParams({ pathname: '/accounts', hash: '#/btc/1/segwit' })).toEqual({
                ...resp,
                params: {
                    symbol: 'btc',
                    accountIndex: 1,
                    accountType: 'segwit',
                },
            });
            expect(getAppWithParams({ pathname: '/accounts', hash: '#/btc/1/legacy' })).toEqual({
                ...resp,
                params: {
                    symbol: 'btc',
                    accountIndex: 1,
                    accountType: 'legacy',
                },
            });
            expect(getAppWithParams({ pathname: '/accounts', hash: '#/eth/2/imported' })).toEqual({
                ...resp,
                params: {
                    symbol: 'eth',
                    accountIndex: 2,
                    accountType: 'imported',
                },
            });
            expect(getAppWithParams({ pathname: '/accounts', hash: '#/btc/NaN' })).toEqual({
                ...resp,
                params: undefined,
            });
            expect(getAppWithParams({ pathname: '/accounts', hash: '#/btc-invalid/0' })).toEqual({
                ...resp,
                params: undefined,
            });
            expect(
                getAppWithParams({ pathname: '/accounts', hash: '#/btc/0/unknown-type' }),
            ).toEqual({
                ...resp,
                params: undefined,
            });
            expect(getAppWithParams({ pathname: '/accounts', hash: '#/btc' })).toEqual({
                ...resp,
                params: undefined,
            });
            expect(getAppWithParams({ pathname: '/accounts', hash: '' })).toEqual({
                ...resp,
                params: undefined,
                route: getRoute('wallet-index'),
            });
        });

        it('earn staking params validation', () => {
            const route = getRoute('earn-staking-position');
            const params = {
                symbol: 'eth',
                accountIndex: 0,
                accountType: 'normal',
                productId: 'eth:eth:everstake:pooled',
            };

            expect(
                getAppWithParams({
                    pathname: '/earn/staking',
                    hash: '#/eth/0/normal/eth:eth:everstake:pooled',
                }),
            ).toEqual({ app: 'earn-staking', params, route });

            // an encoded product id reads the same
            expect(
                getAppWithParams({
                    pathname: '/earn/staking',
                    hash: '#/eth/0/normal/eth%3Aeth%3Aeverstake%3Apooled',
                }).params,
            ).toEqual(params);

            // A debug-only Solana root account has a staking page too.
            expect(
                getAppWithParams({
                    pathname: '/earn/staking',
                    hash: '#/sol/0/root/sol:sol:everstake:native',
                }).params,
            ).toEqual({
                symbol: 'sol',
                accountIndex: 0,
                accountType: 'root',
                productId: 'sol:sol:everstake:native',
            });

            expect(getAppWithParams({ pathname: '/earn/staking', hash: '#/eth/0/normal' })).toEqual(
                {
                    app: 'earn-staking',
                    params: undefined,
                    route,
                },
            );

            expect(
                getAppWithParams({
                    pathname: '/earn/staking',
                    hash: '#/eth/NaN/normal/eth:eth:everstake:pooled',
                }).params,
            ).toBe(undefined);
        });

        it('other params validation', () => {
            expect(getAppWithParams({ pathname: '/' })).toEqual({
                app: 'dashboard',
                params: undefined,
                route: getRoute('suite-index'),
            });

            expect(getAppWithParams({ pathname: '/onboarding/' })).toEqual({
                app: 'onboarding',
                params: undefined,
                route: getRoute('onboarding-index'),
            });

            expect(getAppWithParams({ pathname: '/unknown-route/' })).toEqual({
                app: 'unknown',
                params: undefined,
                route: undefined,
            });

            expect(
                getAppWithParams({
                    pathname: '/earn/yield/deposit',
                    hash: '#/eth/0/normal/0xvault',
                }),
            ).toEqual({
                app: 'earn-yield',
                params: {
                    symbol: 'eth',
                    accountIndex: 0,
                    accountType: 'normal',
                    vaultAddress: '0xvault',
                },
                route: getRoute('earn-yield-deposit'),
            });

            expect(
                getAppWithParams({
                    pathname: '/earn/yield/withdraw',
                    hash: '#/eth/0/normal/0xvault',
                }),
            ).toEqual({
                app: 'earn-yield',
                params: {
                    symbol: 'eth',
                    accountIndex: 0,
                    accountType: 'normal',
                    vaultAddress: '0xvault',
                },
                route: getRoute('earn-yield-withdraw'),
            });

            expect(
                getAppWithParams({
                    pathname: '/earn/yield/deposit',
                    hash: '#/eth/0/normal',
                }),
            ).toEqual({
                app: 'earn-yield',
                params: undefined,
                route: getRoute('earn-yield-deposit'),
            });

            expect(
                getAppWithParams({
                    pathname: '/earn/yield/claim',
                    hash: '#/eth/0/normal',
                }),
            ).toEqual({
                app: 'earn-yield',
                params: {
                    symbol: 'eth',
                    accountIndex: 0,
                    accountType: 'normal',
                },
                route: getRoute('earn-yield-claim'),
            });

            expect(
                getAppWithParams({
                    pathname: '/earn/tron/stake',
                    hash: '#/trx/0/normal',
                }),
            ).toEqual({
                app: 'earn-staking',
                params: {
                    symbol: 'trx',
                    accountIndex: 0,
                    accountType: 'normal',
                },
                route: getRoute('earn-tron-stake'),
            });
        });
    });

    describe('resolvePageName', () => {
        it('returns the page of a route that has one', () => {
            expect(resolvePageName('wallet-tokens')).toBe('wallet-tokens');
        });

        it('returns the parent page of a nested route', () => {
            expect(resolvePageName('wallet-tokens-hidden')).toBe('wallet-tokens');
        });

        it('returns the dashboard for a route without a page', () => {
            expect(resolvePageName('suite-bridge')).toBe('suite-index');
            expect(resolvePageName(undefined)).toBe('suite-index');
        });
    });

    describe('isTradingRoute', () => {
        it.each([
            'wallet-trading-buy',
            'wallet-trading-sell',
            'wallet-trading-exchange',
            'wallet-trading-buy-confirm',
            'wallet-trading-sell-detail',
            'wallet-trading-exchange-detail',
            'wallet-trading-concierge',
            'wallet-trading-transactions',
            'wallet-trading-redirect',
        ] as const)('is true for %s', routeName => {
            expect(isTradingRoute(routeName)).toBe(true);
        });

        it.each([
            undefined,
            'suite-index',
            'suite-earn',
            'wallet-index',
            'earn-staking-position',
            'notifications-index',
        ] as const)('is false for %s', routeName => {
            expect(isTradingRoute(routeName)).toBe(false);
        });
    });
});
