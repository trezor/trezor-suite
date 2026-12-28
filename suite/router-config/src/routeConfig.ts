import type { RouterApp } from './routerApps';

/*
 Steps to add route params:
 1. add params order here (example: wallet or suite-bridge)
 2. add or update param validation in `suite/router/src/router.ts`
 3. add param parsers in `suite/router/src/routerParams.ts` when needed
 4. add params types to `suite/router/src/routes.ts`
*/

// For example #/btc/0/normal
export const walletParams = ['symbol', 'accountIndex', 'accountType'] as const;
export const modalAppParams = ['cancelable', 'variant'] as const;
export const dashboardParams = ['modal', 'networkSymbol'] as const;
export const earnParams = ['symbol', 'accountIndex', 'accountType', 'vaultAddress'] as const;
// For example #/eth/0/normal/eth:eth:everstake:pooled
export const stakingParams = ['symbol', 'accountIndex', 'accountType', 'productId'] as const;
export const assetParams = ['symbol', 'contractAddress'] as const;
// For example #/2 and #/2/eth/0xa0b8…: the number is the multi-chain account as the user counts it.
export const multichainAccountParams = ['accountNumber'] as const;
export const multichainAccountAssetParams = ['accountNumber', 'symbol', 'contractAddress'] as const;

// Do not export, only for type-checking `routes` itself, instead use the inferred `Route` in @suite/router.
type RouteDefinition = {
    name: string;
    // URL path pattern that routes to this page,
    pattern: string;
    // an `app` groups one or more routes by a shared domain (while `route` itself is only a technical entity)
    app: RouterApp;
    // Schema to parse URL hash as segments separated by '/', see walletParams for an example. See top of this file how to add/update them.
    params?: readonly string[];
    // Whether this app has its own layout, and it also effectively makes it a foreground app, see Preloader.tsc
    isFullscreenApp?: boolean;
    // Whether this app renders with priority over Prerequisites, see Preloader.tsc
    isForegroundApp?: boolean;
    // When navigating to this URL, should it be cleared of hash and get parameters?
    // TODO also delete now that suite-start functionality was removed?
    clearUrl?: boolean;
    hasNestedRoutes?: boolean;
    isNestedRoute?: boolean;
};

export const routes = [
    {
        name: 'suite-start',
        pattern: '/start',
        app: 'dashboard',
        clearUrl: true,
    },
    {
        name: 'suite-index',
        pattern: '/',
        app: 'dashboard',
        params: dashboardParams,
    },
    {
        name: 'suite-hidden-tokens',
        pattern: '/hidden-tokens',
        app: 'dashboard',
    },
    {
        name: 'suite-asset',
        pattern: '/asset',
        app: 'dashboard',
        params: assetParams,
    },
    {
        name: 'suite-account',
        pattern: '/account',
        app: 'dashboard',
        params: multichainAccountParams,
    },
    {
        name: 'suite-account-asset',
        pattern: '/account/asset',
        app: 'dashboard',
        params: multichainAccountAssetParams,
    },
    {
        name: 'suite-earn',
        pattern: '/earn',
        app: 'earn',
    },
    {
        name: 'earn-positions',
        pattern: '/earn/positions',
        app: 'earn',
    },
    {
        name: 'suite-refer-a-friend',
        pattern: '/refer-a-friend',
        app: 'refer-a-friend',
    },
    {
        name: 'earn-yield-deposit',
        pattern: '/earn/yield/deposit',
        app: 'earn-yield',
        params: earnParams,
    },
    {
        name: 'earn-yield-withdraw',
        pattern: '/earn/yield/withdraw',
        app: 'earn-yield',
        params: earnParams,
    },
    {
        name: 'earn-yield-claim',
        pattern: '/earn/yield/claim',
        app: 'earn-yield',
        params: earnParams,
    },
    {
        name: 'earn-yield-unwrap',
        pattern: '/earn/yield/unwrap',
        app: 'earn-yield',
        params: earnParams,
    },
    {
        name: 'earn-yield-wrap',
        pattern: '/earn/yield/wrap',
        app: 'earn-yield',
        params: earnParams,
    },
    {
        name: 'earn-yield-vault',
        pattern: '/earn/yield/vault',
        app: 'earn-yield',
        params: earnParams,
    },
    {
        name: 'earn-staking-position',
        pattern: '/earn/staking',
        app: 'earn-staking',
        params: stakingParams,
    },
    {
        name: 'earn-tron',
        pattern: '/earn/tron',
        app: 'earn-staking',
    },
    {
        name: 'earn-tron-stake',
        pattern: '/earn/tron/stake',
        app: 'earn-staking',
        params: earnParams,
    },
    {
        name: 'earn-tron-vote',
        pattern: '/earn/tron/vote',
        app: 'earn-staking',
        params: earnParams,
    },
    {
        name: 'earn-tron-unstake',
        pattern: '/earn/tron/unstake',
        app: 'earn-staking',
        params: earnParams,
    },
    {
        name: 'earn-tron-withdraw',
        pattern: '/earn/tron/withdraw',
        app: 'earn-staking',
        params: earnParams,
    },
    {
        name: 'earn-tron-claim',
        pattern: '/earn/tron/claim',
        app: 'earn-staking',
        params: earnParams,
    },
    {
        name: 'apps-embedding-index',
        pattern: '/apps-embedding',
        app: 'apps-embedding',
    },
    {
        name: 'suite-version',
        pattern: '/version',
        app: 'version',
        isForegroundApp: true,
        params: modalAppParams,
    },
    {
        name: 'suite-bridge-requested',
        pattern: '/bridge-requested',
        app: 'bridge-requested',
        isForegroundApp: true,
        params: modalAppParams,
    },
    {
        name: 'suite-bridge',
        pattern: '/bridge',
        app: 'bridge',
        isForegroundApp: true,
        params: modalAppParams,
    },
    {
        name: 'suite-bridge-deprecated',
        pattern: '/bridge-deprecated',
        app: 'bridge-deprecated',
        isForegroundApp: true,
        params: modalAppParams,
    },
    {
        name: 'suite-connect-popup',
        pattern: '/connect-popup',
        app: 'connect-popup',
        params: modalAppParams,
    },
    {
        name: 'suite-udev',
        pattern: '/udev',
        app: 'udev',
        isForegroundApp: true,
        params: modalAppParams,
    },
    {
        name: 'suite-switch-device',
        pattern: '/switch-device',
        app: 'switch-device',
        isForegroundApp: true,
        params: modalAppParams,
    },
    {
        name: 'onboarding-index',
        pattern: '/onboarding',
        app: 'onboarding',
        isForegroundApp: true,
        isFullscreenApp: true,
    },
    {
        name: 'password-manager-index',
        pattern: '/password-manager',
        app: 'password-manager',
    },
    {
        name: 'settings-index',
        pattern: '/settings',
        app: 'settings',
        params: undefined,
    },
    {
        name: 'settings-debug',
        pattern: '/settings/debug',
        app: 'settings',
    },
    {
        name: 'settings-device',
        pattern: '/settings/device',
        app: 'settings',
    },
    {
        name: 'settings-coins',
        pattern: '/settings/coins',
        app: 'settings',
    },
    {
        name: 'settings-connected-apps',
        pattern: '/settings/connected-apps',
        app: 'settings',
    },
    {
        name: 'recovery-index',
        pattern: '/recovery',
        app: 'recovery',
        isForegroundApp: true,
        params: modalAppParams,
    },
    {
        name: 'backup-index',
        pattern: '/backup',
        app: 'backup',
        isForegroundApp: true,
        params: modalAppParams,
    },
    {
        name: 'firmware-index',
        pattern: '/firmware',
        app: 'firmware',
        isForegroundApp: true,
        params: modalAppParams,
    },
    {
        name: 'firmware-type',
        pattern: '/firmware-type',
        app: 'firmware-type',
        isForegroundApp: true,
        params: modalAppParams,
    },
    {
        name: 'firmware-custom',
        pattern: '/firmware-custom',
        app: 'firmware-custom',
        isForegroundApp: true,
        params: modalAppParams,
    },
    {
        name: 'create-multi-share-backup',
        pattern: '/create-multi-share-backup',
        app: 'create-multi-share-backup',
        isForegroundApp: true,
        params: modalAppParams,
    },
    {
        name: 'create-wallet-backup',
        pattern: '/create-wallet-backup',
        app: 'create-wallet-backup',
        isForegroundApp: true,
        params: modalAppParams,
    },
    {
        name: 'wallet-index',
        pattern: '/accounts',
        app: 'wallet',
        params: walletParams,
    },
    {
        name: 'wallet-send',
        pattern: '/accounts/send',
        app: 'wallet',
        params: walletParams,
    },
    {
        name: 'wallet-receive',
        pattern: '/accounts/receive',
        app: 'wallet',
        params: walletParams,
    },
    {
        name: 'wallet-sign-verify',
        pattern: '/accounts/sign-verify',
        app: 'wallet',
        params: walletParams,
    },
    {
        name: 'wallet-trading-buy',
        pattern: '/accounts/coinmarket/buy',
        app: 'wallet',
    },
    {
        name: 'wallet-trading-exchange',
        pattern: '/accounts/coinmarket/exchange',
        app: 'wallet',
    },
    {
        name: 'wallet-trading-sell',
        pattern: '/accounts/coinmarket/sell',
        app: 'wallet',
    },
    {
        name: 'wallet-trading-concierge',
        pattern: '/accounts/coinmarket/concierge',
        app: 'wallet',
        params: walletParams,
    },
    {
        name: 'wallet-trading-buy-detail',
        pattern: '/accounts/coinmarket/buy/detail',
        app: 'wallet',
    },
    {
        name: 'wallet-trading-sell-detail',
        pattern: '/accounts/coinmarket/sell/detail',
        app: 'wallet',
    },
    {
        name: 'wallet-trading-exchange-detail',
        pattern: '/accounts/coinmarket/exchange/detail',
        app: 'wallet',
    },
    {
        name: 'wallet-trading-buy-confirm',
        pattern: '/accounts/coinmarket/buy/confirm',
        app: 'wallet',
    },
    {
        name: 'wallet-trading-sell-confirm',
        pattern: '/accounts/coinmarket/sell/confirm',
        app: 'wallet',
    },
    {
        name: 'wallet-trading-exchange-confirm',
        pattern: '/accounts/coinmarket/exchange/confirm',
        app: 'wallet',
    },
    {
        name: 'wallet-trading-exchange-approval',
        pattern: '/accounts/coinmarket/exchange/approval',
        app: 'wallet',
    },
    {
        name: 'wallet-trading-exchange-allowance',
        pattern: '/accounts/coinmarket/exchange/allowance',
        app: 'wallet',
    },
    {
        name: 'wallet-trading-redirect',
        pattern: '/coinmarket-redirect',
        app: 'wallet',
        params: walletParams,
    },
    {
        name: 'wallet-trading-transactions',
        pattern: '/accounts/coinmarket/transactions',
        app: 'wallet',
        params: walletParams,
    },
    {
        name: 'wallet-details',
        pattern: '/accounts/details',
        app: 'wallet',
        params: walletParams,
    },
    // Debug only: trading form embed preview
    {
        name: 'wallet-trade',
        pattern: '/accounts/trade',
        app: 'wallet',
        params: walletParams,
    },
    {
        name: 'wallet-tokens',
        pattern: '/accounts/tokens',
        app: 'wallet',
        params: walletParams,
        hasNestedRoutes: true,
    },
    {
        name: 'wallet-tokens-hidden',
        pattern: '/accounts/tokens/hidden',
        app: 'wallet',
        params: walletParams,
        isNestedRoute: true,
    },
    {
        name: 'wallet-tokens-inactive',
        pattern: '/accounts/tokens/inactive',
        app: 'wallet',
        params: walletParams,
        isNestedRoute: true,
    },
    {
        name: 'wallet-tokens-defi',
        pattern: '/accounts/tokens/defi',
        app: 'wallet',
        params: walletParams,
        isNestedRoute: true,
    },
    {
        name: 'wallet-nfts',
        pattern: '/accounts/nfts',
        app: 'wallet',
        params: walletParams,
        hasNestedRoutes: true,
    },
    {
        name: 'wallet-nfts-hidden',
        pattern: '/accounts/nfts/hidden',
        app: 'wallet',
        params: walletParams,
        isNestedRoute: true,
    },

    {
        name: 'wallet-coinjoin',
        pattern: '/accounts/coinjoin',
        app: 'wallet',
        params: walletParams,
    },
    {
        name: 'wallet-anonymize',
        pattern: '/accounts/anonymize',
        app: 'wallet',
        params: walletParams,
    },
    {
        name: 'notifications-index',
        pattern: '/notifications',
        app: 'notifications',
    },
    {
        name: 'history-index',
        pattern: '/history',
        app: 'dashboard',
    },
] as const satisfies RouteDefinition[];
