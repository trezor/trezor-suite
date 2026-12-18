import { type SuiteDeeplink } from './types';

export const SUITE_BRIDGE_DEEPLINK: SuiteDeeplink = 'trezorsuite://bridge-requested-by-a-3rd-party';
export const SUITE_WALLETCONNECT_DEEPLINK: SuiteDeeplink = 'trezorsuite://walletconnect';
export const SUITE_ANCHOR_DEEPLINK_PREFIX: SuiteDeeplink = 'trezorsuite://anchor-';

export const SUITE_TRADING_REDIRECT_DEEPLINKS = {
    buy: 'trezorsuite://buy-redirect',
    sell: 'trezorsuite://sell-redirect',
    exchange: 'trezorsuite://exchange-redirect',
} as const satisfies Record<string, SuiteDeeplink>;
