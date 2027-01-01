const SET_BASE_CURRENCY = '@wallet-settings/set-base-currency';
const FROM_STORAGE = '@wallet-settings/from-storage';
const SET_BITCOIN_AMOUNT_UNITS = '@suite/set-bitcoin-amount-units';
const SET_SUSPICIOUS_TRANSACTIONS_FILTER = '@wallet-settings/set-suspicious-transactions-filter';
const CHANGE_COIN_VISIBILITY = '@wallet-settings/change-coin-visibility';
const SET_MEV_PROTECTION = '@wallet-settings/set-mev-protection';
const SET_NETWORK_RESERVE = '@wallet-settings/set-network-reserve';
const SET_AUTO_EJECT = '@wallet-settings/set-auto-eject';
const SET_ADDRESS_DISPLAY_TYPE = '@wallet-settings/set-address-display-type';
const SET_HOME_ASSETS_TABLE_GROUPING = '@wallet-settings/set-home-assets-table-grouping';
const SET_ARE_HOME_ASSET_SMALL_BALANCES_SHOWN =
    '@wallet-settings/set-are-home-asset-small-balances-shown';
const CLOSE_HOME_ASSET_TABLE_NEW_BANNER = '@wallet-settings/close-home-asset-table-new-banner';
const CLOSE_HOME_ASSET_TABLE_FEEDBACK = '@wallet-settings/close-home-asset-table-feedback';
const SET_ARE_WATCH_ONLY_ACCOUNTS_ENABLED = '@wallet-settings/set-are-watch-only-accounts-enabled';

export const WALLET_SETTINGS = {
    SET_BASE_CURRENCY,
    FROM_STORAGE,
    SET_BITCOIN_AMOUNT_UNITS,
    SET_SUSPICIOUS_TRANSACTIONS_FILTER,
    CHANGE_COIN_VISIBILITY,
    SET_MEV_PROTECTION,
    SET_NETWORK_RESERVE,
    SET_AUTO_EJECT,
    SET_ADDRESS_DISPLAY_TYPE,
    SET_HOME_ASSETS_TABLE_GROUPING,
    SET_ARE_HOME_ASSET_SMALL_BALANCES_SHOWN,
    CLOSE_HOME_ASSET_TABLE_NEW_BANNER,
    CLOSE_HOME_ASSET_TABLE_FEEDBACK,
    SET_ARE_WATCH_ONLY_ACCOUNTS_ENABLED,
} as const;
