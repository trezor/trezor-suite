import { defineMessages } from 'react-intl';

export const messages = defineMessages({
    TR_404_DESCRIPTION: {
        defaultMessage: 'Looks like a wrong URL or broken link.',
        id: 'TR_404_DESCRIPTION',
    },
    TR_404_GO_TO_DASHBOARD: {
        defaultMessage: 'Go to Dashboard',
        id: 'TR_404_GO_TO_DASHBOARD',
    },
    TR_404_TITLE: {
        defaultMessage: 'Error 404: Link not found',
        id: 'TR_404_TITLE',
    },
    TR_NEW_PASSPHRASE_WALLET: {
        defaultMessage: 'New passphrase',
        id: 'TR_NEW_PASSPHRASE_WALLET',
    },
    TR_OPEN_PREVIOUSLY_USED_WALLET: {
        defaultMessage: 'Open previously used',
        id: 'TR_OPEN_PREVIOUSLY_USED_WALLET',
    },
    TR_WALLET_PASSPHRASE_WALLET: {
        defaultMessage: 'Passphrase wallet',
        id: 'TR_WALLET_PASSPHRASE_WALLET',
    },
    TR_ACCOUNT_ENABLE_PASSPHRASE: {
        defaultMessage: 'Enable passphrase',
        id: 'TR_ACCOUNT_ENABLE_PASSPHRASE',
    },
    TR_ACCOUNT_EXCEPTION_DISCOVERY_EMPTY: {
        defaultMessage: 'No assets are active',
        id: 'TR_ACCOUNT_EXCEPTION_DISCOVERY_EMPTY',
    },
    TR_DASHBOARD_ACTIVATE_ASSETS_DESC: {
        defaultMessage: 'Add the networks you want to use.',
        id: 'TR_DASHBOARD_ACTIVATE_ASSETS_DESC',
    },
    TR_DASHBOARD_MODAL_ACTIVATE_ASSETS_TITLE: {
        defaultMessage: 'Add your networks',
        id: 'TR_DASHBOARD_MODAL_ACTIVATE_ASSETS_TITLE',
    },
    TR_DASHBOARD_MODAL_ACTIVATE_ASSETS_DESC: {
        defaultMessage: 'You can buy or receive assets on any network you enable.',
        id: 'TR_DASHBOARD_MODAL_ACTIVATE_ASSETS_DESC',
    },
    TR_DASHBOARD_MODAL_ACTIVATE_ASSETS_NOTE: {
        defaultMessage: 'Change your networks anytime in Settings.',
        id: 'TR_DASHBOARD_MODAL_ACTIVATE_ASSETS_NOTE',
    },
    TR_ACCOUNT_EXCEPTION_DISCOVERY_EMPTY_DESC: {
        defaultMessage: 'Go to settings to activate assets.',
        id: 'TR_ACCOUNT_EXCEPTION_DISCOVERY_EMPTY_DESC',
    },
    TR_ACCOUNT_EXCEPTION_DISCOVERY_ERROR: {
        defaultMessage: 'Account discovery error',
        id: 'TR_ACCOUNT_EXCEPTION_DISCOVERY_ERROR',
    },
    TR_ACCOUNT_EXCEPTION_DISCOVERY_DESCRIPTION: {
        defaultMessage: 'We were unable to discover your accounts.',
        id: 'TR_ACCOUNT_EXCEPTION_DISCOVERY_DESCRIPTION',
    },
    TR_ACCOUNT_EXCEPTION_NOT_ENABLED: {
        defaultMessage: '{networkName} not activated in settings.',
        id: 'TR_ACCOUNT_EXCEPTION_NOT_ENABLED',
    },
    TR_ACCOUNT_EXCEPTION_NOT_EXIST: {
        defaultMessage: "Account doesn't exist",
        id: 'TR_ACCOUNT_EXCEPTION_NOT_EXIST',
    },
    TR_ASSET_EXCEPTION_NOT_EXIST: {
        defaultMessage: "Asset doesn't exist",
        id: 'TR_ASSET_EXCEPTION_NOT_EXIST',
    },
    TR_EARN_YIELD_VAULT_NOT_EXIST: {
        defaultMessage: "Vault doesn't exist",
        id: 'TR_EARN_YIELD_VAULT_NOT_EXIST',
    },
    TR_EARN_STAKING_PRODUCT_NOT_EXIST: {
        defaultMessage: "Staking product doesn't exist",
        id: 'TR_EARN_STAKING_PRODUCT_NOT_EXIST',
    },
    TR_EARN_YIELD_TOKEN_NOT_EXIST: {
        defaultMessage: "Token doesn't exist",
        id: 'TR_EARN_YIELD_TOKEN_NOT_EXIST',
    },
    TR_EARN_DEFI_YIELD_NETWORK_NOT_SUPPORTED: {
        defaultMessage: "Account network doesn't support DeFi Yield.",
        id: 'TR_EARN_DEFI_YIELD_NETWORK_NOT_SUPPORTED',
    },
    TR_EARN_DEFI_YIELD_OPPORTUNITIES_ERROR: {
        defaultMessage: 'Unable to load DeFi Yield opportunities.',
        id: 'TR_EARN_DEFI_YIELD_OPPORTUNITIES_ERROR',
    },
    TR_EARN_YIELD_VAULT: {
        defaultMessage: 'Vault',
        id: 'TR_EARN_YIELD_VAULT',
    },
    TR_EARN_YIELD_APPROVE_TOKEN_SPENDING_DESCRIPTION: {
        defaultMessage:
            'Approve the vault to spend your {displaySymbol} for the deposit. The vault pulls the tokens from your account, which is why this approval comes first.',
        id: 'TR_EARN_YIELD_APPROVE_TOKEN_SPENDING_DESCRIPTION',
    },
    TR_EARN_YIELD_APPROVAL_VALUE_MINIMAL_INFO: {
        id: 'TR_EARN_YIELD_APPROVAL_VALUE_MINIMAL_INFO',
        defaultMessage:
            "Approve the exact amount for the vault. Valid until fully used or revoked, then you'll need to approve again and pay a network fee.",
    },
    TR_EARN_YIELD_APPROVAL_VALUE_INFINITE_INFO: {
        id: 'TR_EARN_YIELD_APPROVAL_VALUE_INFINITE_INFO',
        defaultMessage:
            'Approve once and avoid future network fees. The vault can spend any amount until you revoke the approval.',
    },
    TR_EARN_YIELD_APPROVAL_VALUE_INFINITE_WARNING: {
        id: 'TR_EARN_YIELD_APPROVAL_VALUE_INFINITE_WARNING',
        defaultMessage: 'If the vault is compromised, all your {send} may be lost.',
    },
    TR_EARN_YIELD_REVOKE_TOKEN_SPENDING_DESCRIPTION: {
        defaultMessage: "Revoke this vault's approved spending limit for your {displaySymbol}.",
        id: 'TR_EARN_YIELD_REVOKE_TOKEN_SPENDING_DESCRIPTION',
    },
    TR_ACCOUNT_OUT_OF_SYNC: {
        defaultMessage: 'Account sync in progress.',
        id: 'TR_ACCOUNT_OUT_OF_SYNC',
    },
    TR_ACCOUNT_IMPORTED_ANNOUNCEMENT: {
        defaultMessage:
            "A watch-only account is a public address you've imported into your wallet, allowing the wallet to watch for outputs but not spend them.",
        id: 'TR_ACCOUNT_IMPORTED_ANNOUNCEMENT',
    },
    TR_ANY_TREZOR: {
        defaultMessage: 'any Trezor',
        description: 'Used as a variable for device name',
        id: 'TR_ANY_TREZOR',
    },
    TR_FILTERS: {
        defaultMessage: 'Filters',
        id: 'TR_FILTERS',
    },
    TR_SUSPICIOUS_TRANSACTIONS: {
        defaultMessage: 'Suspicious transactions',
        id: 'TR_SUSPICIOUS_TRANSACTIONS',
    },
    TR_SHOW_ALL: {
        defaultMessage: 'Show all',
        id: 'TR_SHOW_ALL',
    },
    TR_HIDE_SUSPICIOUS: {
        defaultMessage: 'Hide suspicious',
        id: 'TR_HIDE_SUSPICIOUS',
    },
    TR_DEFAULT: {
        defaultMessage: 'Default',
        id: 'TR_DEFAULT',
    },
    TR_HIDE_SCAM_TRANSACTIONS_TOOLTIP: {
        defaultMessage: 'Hide suspicious transactions for a cleaner view.',
        id: 'TR_HIDE_SCAM_TRANSACTIONS_TOOLTIP',
    },
    TR_HIDE_SUSPICIOUS_TRANSACTIONS_DESCRIPTION: {
        defaultMessage: 'Crypto moves fast. Our filters may not always be 100% up to date.',
        id: 'TR_HIDE_SUSPICIOUS_TRANSACTIONS_DESCRIPTION',
    },
    TR_SHOW_UNBLURRED: {
        defaultMessage: 'Show unblurred',
        id: 'TR_SHOW_UNBLURRED',
    },
    TR_SHOW_UNBLURRED_TRANSACTIONS_DESCRIPTION: {
        defaultMessage: "Suspicious transactions stay flagged but details aren't blurred.",
        id: 'TR_SHOW_UNBLURRED_TRANSACTIONS_DESCRIPTION',
    },
    TR_ACCOUNT_IS_EMPTY_TITLE: {
        defaultMessage: 'No transactions',
        id: 'TR_ACCOUNT_IS_EMPTY_TITLE',
    },
    TR_NO_VISIBLE_TRANSACTIONS: {
        defaultMessage:
            'No transactions found. Still looking? Show suspicious transactions using the filter menu above. Stay cautious—some may be risky.',
        id: 'TR_NO_VISIBLE_TRANSACTIONS',
    },
    TR_NO_RECENT_TRANSACTIONS: {
        defaultMessage:
            'No recent transactions. Only recent history is loaded by default; use the button below to load older transactions.',
        id: 'TR_NO_RECENT_TRANSACTIONS',
    },
    TR_HISTORY_COVERED_SINCE: {
        defaultMessage: 'Showing transactions since {date}',
        id: 'TR_HISTORY_COVERED_SINCE',
    },
    TR_ACCOUNT_PASSPHRASE_DISABLED: {
        defaultMessage: 'Change passphrase settings to use this device',
        id: 'TR_ACCOUNT_PASSPHRASE_DISABLED',
    },
    TR_ACQUIRE_DEVICE: {
        defaultMessage: 'Use Trezor here',
        description:
            'call-to-action to use device in current window when it is used in other window',
        id: 'TR_ACQUIRE_DEVICE',
    },
    TR_RECONNECT_DEVICE_DESCRIPTION: {
        defaultMessage:
            "If closing tabs and refreshing this page didn't help, try reconnecting your Trezor.",
        id: 'TR_RECONNECT_DEVICE_DESCRIPTION',
    },
    TR_RECONNECT_DEVICE_DESCRIPTION_DESKTOP: {
        defaultMessage:
            "If closing tabs and reopening Trezor Suite doesn't help, try reconnecting your Trezor.",
        id: 'TR_RECONNECT_DEVICE_DESCRIPTION_DESKTOP',
    },
    TR_ACQUIRE_DEVICE_TITLE: {
        defaultMessage: 'Another session is running',
        id: 'TR_ACQUIRE_DEVICE_TITLE',
    },
    TR_ADD: {
        id: 'TR_ADD',
        defaultMessage: 'Add',
    },
    TR_ENABLE: {
        id: 'TR_ENABLE',
        defaultMessage: 'Enable',
    },
    TR_ADD_ACCOUNT: {
        defaultMessage: 'Add account',
        id: 'TR_ADD_ACCOUNT',
    },
    TR_ACCOUNT_COUNT: {
        defaultMessage: '{count, plural, one {# account} other {# accounts}}',
        id: 'TR_ACCOUNT_COUNT',
    },
    TR_ADD_ACCOUNT_NETWORKS_BANNER_TITLE: {
        defaultMessage: 'Networks power your accounts',
        id: 'TR_ADD_ACCOUNT_NETWORKS_BANNER_TITLE',
    },
    TR_ADD_ACCOUNT_NETWORKS_BANNER_DESCRIPTION: {
        defaultMessage:
            "You'll only see accounts on networks you've already enabled. Enable more and your accounts will load automatically.",
        id: 'TR_ADD_ACCOUNT_NETWORKS_BANNER_DESCRIPTION',
    },
    TR_OK_GOT_IT: {
        defaultMessage: 'Ok, got it',
        id: 'TR_OK_GOT_IT',
    },
    TR_SHOW_COINS_FILTER: {
        defaultMessage: 'Show filter',
        id: 'TR_SHOW_COINS_FILTER',
    },
    TR_HIDE_COINS_FILTER: {
        defaultMessage: 'Hide filter',
        id: 'TR_HIDE_COINS_FILTER',
    },
    TR_ADD_NETWORK_ACCOUNT: {
        defaultMessage: 'Add {network} account',
        id: 'TR_ADD_NETWORK_ACCOUNT',
    },
    TR_SELECT_ADDRESS_TYPE: {
        defaultMessage: 'Select address type',
        id: 'TR_SELECT_ADDRESS_TYPE',
    },
    TR_ADD_HIDDEN_WALLET: {
        defaultMessage: 'Passphrase wallet',
        id: 'TR_ADD_HIDDEN_WALLET',
    },
    TR_ADD_WALLET: {
        defaultMessage: 'Standard wallet',
        id: 'TR_ADD_WALLET',
    },
    TR_PASSPHRASE_WALLET_NEEDS_ENABLED_NETWORK: {
        defaultMessage: 'Activate at least one asset before adding a Passphrase wallet.',
        id: 'TR_PASSPHRASE_WALLET_NEEDS_ENABLED_NETWORK',
    },
    TR_RECIPIENT_ADDRESS: {
        defaultMessage: 'Recipient address',
        description: 'Used as label for send address input',
        id: 'TR_RECIPIENT_ADDRESS',
    },
    TR_XPUB: {
        defaultMessage: 'Public key (XPUB)',
        id: 'TR_XPUB',
    },
    TR_ADDRESS: {
        id: 'TR_ADDRESS',
        defaultMessage: 'Address',
    },
    TR_ADDRESSES_FRESH: {
        id: 'TR_ADDRESSES_FRESH',
        defaultMessage: 'Fresh addresses',
    },
    TR_ADDRESSES_USED: {
        id: 'TR_ADDRESSES_USED',
        defaultMessage: 'Used addresses',
    },
    TR_ADDRESSES_CHANGE: {
        id: 'TR_ADDRESSES_CHANGE',
        defaultMessage: 'Change addresses',
    },
    TR_TRADE_REDIRECTING: {
        defaultMessage: 'Redirecting ...',
        id: 'TR_TRADE_REDIRECTING',
    },
    TR_FRACTION_BUTTONS_10_PERCENT: {
        defaultMessage: '10%',
        id: 'TR_FRACTION_BUTTONS_10_PERCENT',
    },
    TR_FRACTION_BUTTONS_25_PERCENT: {
        defaultMessage: '25%',
        id: 'TR_FRACTION_BUTTONS_25_PERCENT',
    },
    TR_FRACTION_BUTTONS_50_PERCENT: {
        defaultMessage: '50%',
        id: 'TR_FRACTION_BUTTONS_50_PERCENT',
    },
    TR_FRACTION_BUTTONS_MAX: {
        defaultMessage: 'Max',
        id: 'TR_FRACTION_BUTTONS_MAX',
    },
    TR_FRACTION_BUTTONS_REWARDS: {
        defaultMessage: 'Rewards',
        id: 'TR_FRACTION_BUTTONS_REWARDS',
    },
    TR_RECEIVE_ACCOUNT_NOT_SELECTED: {
        id: 'TR_RECEIVE_ACCOUNT_NOT_SELECTED',
        defaultMessage: 'Not selected',
    },
    TR_EXCHANGE_FIXED_OFFERS_INFO: {
        id: 'TR_EXCHANGE_FIXED_OFFERS_INFO',
        defaultMessage:
            "Fixed-rate offers guarantee a set amount at the end of the exchange, but they're usually less favorable, giving you less crypto for your money.",
    },
    TR_EXCHANGE_FLOAT_OFFERS_INFO: {
        id: 'TR_EXCHANGE_FLOAT_OFFERS_INFO',
        defaultMessage:
            "Floating-rate offers may result in slight changes to the final amount due to market fluctuations, but they're typically higher, so you could receive more crypto.",
    },
    TR_TRADING_DISABLED_TITLE_BUY: {
        defaultMessage: 'Buy is temporarily unavailable',
        id: 'TR_TRADING_DISABLED_TITLE_BUY',
    },
    TR_TRADING_DISABLED_TITLE_SELL: {
        defaultMessage: 'Sell is temporarily unavailable',
        id: 'TR_TRADING_DISABLED_TITLE_SELL',
    },
    TR_TRADING_DISABLED_TITLE_EXCHANGE: {
        defaultMessage: 'Swap is temporarily unavailable',
        id: 'TR_TRADING_DISABLED_TITLE_EXCHANGE',
    },
    TR_TRADING_DISABLED_TITLE_CONCIERGE: {
        defaultMessage: 'Concierge is temporarily unavailable',
        id: 'TR_TRADING_DISABLED_TITLE_CONCIERGE',
    },
    TR_TRADING_DISABLED_DESCRIPTION_BUY: {
        defaultMessage: "We've paused buying for now. Please try again later.",
        id: 'TR_TRADING_DISABLED_DESCRIPTION_BUY',
    },
    TR_TRADING_DISABLED_DESCRIPTION_SELL: {
        defaultMessage: "We've paused selling for now. Please try again later.",
        id: 'TR_TRADING_DISABLED_DESCRIPTION_SELL',
    },
    TR_TRADING_DISABLED_DESCRIPTION_EXCHANGE: {
        defaultMessage: "We've paused swapping for now. Please try again later.",
        id: 'TR_TRADING_DISABLED_DESCRIPTION_EXCHANGE',
    },
    TR_TRADING_DISABLED_DESCRIPTION_CONCIERGE: {
        defaultMessage: "We've paused Concierge for now. Please try again later.",
        id: 'TR_TRADING_DISABLED_DESCRIPTION_CONCIERGE',
    },
    TR_TRADING_ALL_DISABLED_TITLE: {
        defaultMessage: 'Trading is temporarily unavailable',
        id: 'TR_TRADING_ALL_DISABLED_TITLE',
    },
    TR_TRADING_ALL_DISABLED_DESCRIPTION: {
        defaultMessage:
            "We've temporarily paused buying, selling, and swapping. Your funds are safe. Please try again later.",
        id: 'TR_TRADING_ALL_DISABLED_DESCRIPTION',
    },
    TR_TRADING_RESTRICTED: {
        defaultMessage: 'Trading is not available in your region.',
        id: 'TR_TRADING_RESTRICTED',
    },
    TR_TRADING_HEADER_DESCRIPTION: {
        defaultMessage: 'View and track your {type} in trade history.',
        id: 'TR_TRADING_HEADER_DESCRIPTION',
    },
    TR_TRADING_HEADER_PROCESSING_TITLE: {
        defaultMessage: 'Your {type} is being processed',
        id: 'TR_TRADING_HEADER_PROCESSING_TITLE',
    },
    TR_TRADING_HEADER_PROCESSING_DESCRIPTION: {
        defaultMessage:
            'You can leave this screen. View your {type} status anytime in trade history.',
        id: 'TR_TRADING_HEADER_PROCESSING_DESCRIPTION',
    },
    TR_TRADING_CONCIERGE_TITLE: {
        defaultMessage: 'Large trades, made simple',
        id: 'TR_TRADING_CONCIERGE_TITLE',
    },
    TR_TRADING_CONCIERGE_DESCRIPTION: {
        defaultMessage:
            'Get private, competitive pricing for trades over 50,000 EUR, handled by a dedicated specialist.',
        id: 'TR_TRADING_CONCIERGE_DESCRIPTION',
    },
    TR_TRADING_CONCIERGE_BENEFIT_PRICING_TITLE: {
        defaultMessage: 'Competitive pricing',
        id: 'TR_TRADING_CONCIERGE_BENEFIT_PRICING_TITLE',
    },
    TR_TRADING_CONCIERGE_BENEFIT_PRICING_DESCRIPTION: {
        defaultMessage: 'Avoid slippage and get a tailored quote for your trade.',
        id: 'TR_TRADING_CONCIERGE_BENEFIT_PRICING_DESCRIPTION',
    },
    TR_TRADING_CONCIERGE_BENEFIT_SPECIALIST_TITLE: {
        defaultMessage: 'Dedicated specialist',
        id: 'TR_TRADING_CONCIERGE_BENEFIT_SPECIALIST_TITLE',
    },
    TR_TRADING_CONCIERGE_BENEFIT_SPECIALIST_DESCRIPTION: {
        defaultMessage: 'One expert handles your trade and answers all your questions.',
        id: 'TR_TRADING_CONCIERGE_BENEFIT_SPECIALIST_DESCRIPTION',
    },
    TR_TRADING_CONCIERGE_BENEFIT_EXECUTION_TITLE: {
        defaultMessage: 'Expedited execution & settlement',
        id: 'TR_TRADING_CONCIERGE_BENEFIT_EXECUTION_TITLE',
    },
    TR_TRADING_CONCIERGE_BENEFIT_EXECUTION_DESCRIPTION: {
        defaultMessage:
            'Lock in your price instantly. Funds typically arrive the next business day.',
        id: 'TR_TRADING_CONCIERGE_BENEFIT_EXECUTION_DESCRIPTION',
    },
    TR_TRADING_DETAIL_PROCESSING: {
        defaultMessage: '{providerName} is processing your {type}',
        id: 'TR_TRADING_DETAIL_PROCESSING',
    },
    TR_TRADING_DETAIL_WILL_PROCESS: {
        defaultMessage: '{providerName} will process your {type}',
        id: 'TR_TRADING_DETAIL_WILL_PROCESS',
    },
    TR_TRADING_DETAIL_PROCESSED: {
        defaultMessage: '{providerName} has processed your {type}',
        id: 'TR_TRADING_DETAIL_PROCESSED',
    },
    TR_TRADING_DETAIL_SWAPPING_ON_PROVIDER: {
        defaultMessage: 'Swapping on {providerName}',
        id: 'TR_TRADING_DETAIL_SWAPPING_ON_PROVIDER',
    },
    TR_TRADING_DETAIL_SWAPPED_ON_PROVIDER: {
        defaultMessage: 'Swapped on {providerName}',
        id: 'TR_TRADING_DETAIL_SWAPPED_ON_PROVIDER',
    },
    TR_TRADING_DETAIL_SENDING_TRANSACTION: {
        defaultMessage: 'Sending transaction',
        id: 'TR_TRADING_DETAIL_SENDING_TRANSACTION',
    },
    TR_TRADING_DETAIL_TRANSACTION_SENT: {
        defaultMessage: 'Transaction sent',
        id: 'TR_TRADING_DETAIL_TRANSACTION_SENT',
    },
    TR_TRADING_DETAIL_PLACED: {
        defaultMessage: 'Placed',
        id: 'TR_TRADING_DETAIL_PLACED',
    },
    TR_TRADING_DETAIL_TRANSACTION_ID: {
        defaultMessage: 'Transaction ID',
        id: 'TR_TRADING_DETAIL_TRANSACTION_ID',
    },
    TR_TRADING_DETAIL_CHECK_STATUS: {
        defaultMessage: 'Check status on {providerName}',
        id: 'TR_TRADING_DETAIL_CHECK_STATUS',
    },
    TR_TRADING_SWAP_MODAL_SECURITY_HEADER: {
        defaultMessage: 'Security first with your Trezor',
        id: 'TR_TRADING_SWAP_MODAL_SECURITY_HEADER',
        dynamic: true,
    },
    TR_TRADING_SWAP_DEX_MODAL_SECURITY_HEADER: {
        defaultMessage: 'Security first with your Trezor',
        id: 'TR_TRADING_SWAP_DEX_MODAL_SECURITY_HEADER',
        dynamic: true,
    },
    TR_TRADING_MISSING_COMPOSED_DATA: {
        defaultMessage: 'Missing composed data',
        id: 'TR_TRADING_MISSING_COMPOSED_DATA',
    },
    TR_TRADING_MISSING_FEE_LEVEL: {
        defaultMessage: 'Missing fee level',
        id: 'TR_TRADING_MISSING_FEE_LEVEL',
    },
    TR_TRADING_COMPOSE_FAILED: {
        defaultMessage: 'Unable to create transaction. {error}',
        id: 'TR_TRADING_COMPOSE_FAILED',
    },
    TR_TRADING_ERROR_WITH_PARTNER_MESSAGE: {
        defaultMessage: '{base} Message from partner: {partnerMessage}',
        id: 'TR_TRADING_ERROR_WITH_PARTNER_MESSAGE',
    },
    TR_TRADING_ERROR_UNKNOWN: {
        defaultMessage: 'An unexpected error occurred. Please try again.',
        id: 'TR_TRADING_ERROR_UNKNOWN',
    },
    TR_TRADING_ERROR_INVALID_AMOUNT: {
        defaultMessage: 'The amount is out of range.',
        id: 'TR_TRADING_ERROR_INVALID_AMOUNT',
    },
    TR_TRADING_ERROR_INVALID_AMOUNT_DETAILED: {
        defaultMessage: 'The amount is out of range. Minimum {min}, maximum {max}.',
        id: 'TR_TRADING_ERROR_INVALID_AMOUNT_DETAILED',
    },
    TR_TRADING_ERROR_INVALID_PAIR: {
        defaultMessage: 'This trading pair is not supported.',
        id: 'TR_TRADING_ERROR_INVALID_PAIR',
    },
    TR_TRADING_ERROR_INVALID_PAIR_DETAILED: {
        defaultMessage: 'This trading pair ({send} → {receive}) is not supported.',
        id: 'TR_TRADING_ERROR_INVALID_PAIR_DETAILED',
    },
    TR_TRADING_ERROR_INVALID_ADDRESS: {
        defaultMessage: 'The provided address is invalid.',
        id: 'TR_TRADING_ERROR_INVALID_ADDRESS',
    },
    TR_TRADING_ERROR_INVALID_ADDRESS_DETAILED: {
        defaultMessage: 'The provided {key} address is invalid.',
        id: 'TR_TRADING_ERROR_INVALID_ADDRESS_DETAILED',
    },
    TR_TRADING_ERROR_UNAVAILABLE: {
        defaultMessage: 'This service is currently unavailable.',
        id: 'TR_TRADING_ERROR_UNAVAILABLE',
    },
    TR_TRADING_ERROR_UNAVAILABLE_DETAILED: {
        defaultMessage: '{entityType} {entityValue} is currently unavailable.',
        id: 'TR_TRADING_ERROR_UNAVAILABLE_DETAILED',
    },
    TR_TRADING_ERROR_INVALID_INPUT: {
        defaultMessage: 'There was a problem with the trade parameters.',
        id: 'TR_TRADING_ERROR_INVALID_INPUT',
    },
    TR_TRADING_ERROR_INVALID_INPUT_DETAILED: {
        defaultMessage: 'Invalid trade parameters: {inputs}.',
        id: 'TR_TRADING_ERROR_INVALID_INPUT_DETAILED',
    },
    TR_TRADING_ERROR_INVALID_RESPONSE: {
        defaultMessage: 'Invalid response from the exchange.',
        id: 'TR_TRADING_ERROR_INVALID_RESPONSE',
    },
    TR_TRADING_ERROR_INVALID_RESPONSE_DETAILED: {
        defaultMessage: 'Invalid response from the exchange: {errors}.',
        id: 'TR_TRADING_ERROR_INVALID_RESPONSE_DETAILED',
    },
    TR_TRADING_ERROR_NO_RESPONSE: {
        defaultMessage: 'No response from the exchange. Please try again.',
        id: 'TR_TRADING_ERROR_NO_RESPONSE',
    },
    TR_TRADING_ERROR_TRADE_NOT_FOUND: {
        defaultMessage: 'The trade could not be found.',
        id: 'TR_TRADING_ERROR_TRADE_NOT_FOUND',
    },
    TR_TRADING_ERROR_TRADE_NOT_FOUND_DETAILED: {
        defaultMessage: 'Trade {id} could not be found.',
        id: 'TR_TRADING_ERROR_TRADE_NOT_FOUND_DETAILED',
    },
    TR_TRADING_ERROR_TRADE_EXPIRED: {
        defaultMessage: 'The trade expired. Please start a new one.',
        id: 'TR_TRADING_ERROR_TRADE_EXPIRED',
    },
    TR_TRADING_ERROR_TRADE_EXPIRED_DETAILED: {
        defaultMessage: 'The trade expired (order ID {orderId}). Please start a new one.',
        id: 'TR_TRADING_ERROR_TRADE_EXPIRED_DETAILED',
    },
    TR_TRADING_ERROR_TRADE_FAILED: {
        defaultMessage: 'The trade failed. Please contact support.',
        id: 'TR_TRADING_ERROR_TRADE_FAILED',
    },
    TR_TRADING_ERROR_TRADE_FAILED_DETAILED: {
        defaultMessage: 'The trade failed. Please contact support with order ID {orderId}.',
        id: 'TR_TRADING_ERROR_TRADE_FAILED_DETAILED',
    },
    TR_TRADING_ERROR_TRADE_REFUNDED: {
        defaultMessage: 'The trade failed and will be refunded.',
        id: 'TR_TRADING_ERROR_TRADE_REFUNDED',
    },
    TR_TRADING_ERROR_TRADE_REFUNDED_DETAILED: {
        defaultMessage: 'The trade failed and will be refunded. Order ID {orderId}.',
        id: 'TR_TRADING_ERROR_TRADE_REFUNDED_DETAILED',
    },
    TR_TRADING_ERROR_TRADE_IS_NOT_POSSIBLE: {
        defaultMessage: 'Swap is not possible, please choose a different provider.',
        id: 'TR_TRADING_ERROR_TRADE_IS_NOT_POSSIBLE',
    },
    TR_TRADING_CANNOT_CREATE_TRANSACTION: {
        defaultMessage: 'Unable to create transaction',
        id: 'TR_TRADING_CANNOT_CREATE_TRANSACTION',
    },
    TR_TRADING_CANNOT_SEND_TRANSACTION: {
        defaultMessage: 'Unable to send transaction, missing data',
        id: 'TR_TRADING_CANNOT_SEND_TRANSACTION',
    },
    TR_TRADING_SIGN_TRANSACTION_FAILED: {
        defaultMessage: 'Check your Trezor and try again',
        id: 'TR_TRADING_SIGN_TRANSACTION_FAILED',
    },
    TR_TRADING_INCORRECT_SERIALIZED_DATA: {
        defaultMessage: "Unable to send transaction—the serialized data isn't valid.",
        id: 'TR_TRADING_INCORRECT_SERIALIZED_DATA',
    },
    TR_TRADING_NO_RESPONSE: {
        defaultMessage: 'No response from the server {error}',
        id: 'TR_TRADING_NO_RESPONSE',
    },
    TR_TRADING_INVALID_RESPONSE: {
        defaultMessage: 'Invalid response from the server',
        id: 'TR_TRADING_INVALID_RESPONSE',
    },
    TR_TRADING_NO_OFFER_BUY_OR_SELL: {
        defaultMessage: 'No offers found. Adjust the currency, assets, or amounts.',
        id: 'TR_TRADING_NO_OFFER_BUY_OR_SELL',
    },
    TR_TRADING_NO_OFFER_BUY_OR_SELL_TOR: {
        defaultMessage:
            'No offers found. Adjust the currency, assets, amounts, or disable Tor to see more offers.',
        id: 'TR_TRADING_NO_OFFER_BUY_OR_SELL_TOR',
    },
    TR_TRADING_NO_OFFER_SWAP_TOR: {
        defaultMessage:
            'No offers found. Adjust the assets, amounts, or disable Tor to see more offers.',
        id: 'TR_TRADING_NO_OFFER_SWAP_TOR',
    },
    TR_TRADING_DISABLE_TOR: {
        defaultMessage: 'Disable Tor to see better offers.',
        id: 'TR_TRADING_DISABLE_TOR',
    },
    TR_NO_OFFERS_AVAILABLE: {
        defaultMessage: 'No offers available',
        id: 'TR_NO_OFFERS_AVAILABLE',
    },
    TR_READY_ON: {
        defaultMessage: 'Ready on',
        id: 'TR_READY_ON',
    },
    TR_ALL_NETWORKS: {
        defaultMessage: 'All networks',
        id: 'TR_ALL_NETWORKS',
    },
    TR_ASSET_PICKER_NETWORK_FILTER: {
        defaultMessage: 'Network',
        id: 'TR_ASSET_PICKER_NETWORK_FILTER',
    },
    TR_SELECT_TOKEN: {
        defaultMessage: 'Select asset',
        id: 'TR_SELECT_TOKEN',
    },
    TR_SEARCH_TOKEN_IN_SEND_FORM_MODAL: {
        defaultMessage: 'Search by name, symbol, or contract address',
        id: 'TR_SEARCH_TOKEN_IN_SEND_FORM_MODAL',
    },
    TR_TOKEN_NOT_FOUND: {
        defaultMessage: 'No token found',
        id: 'TR_TOKEN_NOT_FOUND',
    },
    TR_TOKEN_TRY_DIFFERENT_SEARCH: {
        defaultMessage: 'Try a different search.',
        id: 'TR_TOKEN_TRY_DIFFERENT_SEARCH',
    },
    TR_EXCHANGE_STATUS_ERROR: {
        defaultMessage: 'Rejected',
        id: 'TR_EXCHANGE_STATUS_ERROR',
    },
    TR_EXCHANGE_STATUS_SUCCESS: {
        defaultMessage: 'Approved',
        id: 'TR_EXCHANGE_STATUS_SUCCESS',
    },
    TR_EXCHANGE_STATUS_KYC: {
        defaultMessage: 'KYC',
        id: 'TR_EXCHANGE_STATUS_KYC',
    },
    TR_EXCHANGE_STATUS_CONFIRMING: {
        defaultMessage: 'Pending',
        id: 'TR_EXCHANGE_STATUS_CONFIRMING',
    },
    TR_EXCHANGE_STATUS_CONVERTING: {
        defaultMessage: 'Converting',
        id: 'TR_EXCHANGE_STATUS_CONVERTING',
    },
    TR_EXCHANGE_DETAIL_COMPLETE_TITLE: {
        defaultMessage: 'Swap complete',
        id: 'TR_EXCHANGE_DETAIL_COMPLETE_TITLE',
    },
    TR_EXCHANGE_DETAIL_COMPLETE_TEXT: {
        defaultMessage: 'Funds are in your account. View your swap in trade history.',
        id: 'TR_EXCHANGE_DETAIL_COMPLETE_TEXT',
    },
    TR_EXCHANGE_DETAIL_COMPLETE_BUTTON: {
        defaultMessage: 'Start new swap',
        id: 'TR_EXCHANGE_DETAIL_COMPLETE_BUTTON',
    },
    TR_EXCHANGE_DETAIL_RETURNED_TITLE: {
        defaultMessage: 'Your swap was returned',
        id: 'TR_EXCHANGE_DETAIL_RETURNED_TITLE',
    },
    TR_EXCHANGE_DETAIL_RETURNED_TEXT: {
        defaultMessage:
            'Your funds have been returned to your account. Reach out to {providerName}’s support if you have any issues.',
        id: 'TR_EXCHANGE_DETAIL_RETURNED_TEXT',
    },
    TR_EXCHANGE_DETAIL_RETURNED_BUTTON: {
        defaultMessage: 'Start new swap',
        id: 'TR_EXCHANGE_DETAIL_RETURNED_BUTTON',
    },
    TR_EXCHANGE_DETAIL_KYC_REQUESTED_TITLE: {
        defaultMessage: 'KYC requested',
        id: 'TR_EXCHANGE_DETAIL_KYC_REQUESTED_TITLE',
    },
    TR_EXCHANGE_DETAIL_KYC_REQUESTED_TEXT: {
        defaultMessage:
            'The provider has marked this transaction as “suspicious” and you may be required to complete their KYC process to finish the trade. Contact {providerName}’s support to proceed.',
        id: 'TR_EXCHANGE_DETAIL_KYC_REQUESTED_TEXT',
    },
    TR_EXCHANGE_DETAIL_KYC_REQUESTED_BUTTON: {
        defaultMessage: 'Contact {providerName}',
        id: 'TR_EXCHANGE_DETAIL_KYC_REQUESTED_BUTTON',
    },
    TR_APPROVAL_APPROVE_TOKEN_SPENDING: {
        defaultMessage: 'Approve {displaySymbol} spending',
        id: 'TR_APPROVAL_APPROVE_TOKEN_SPENDING',
    },
    TR_APPROVAL_REVOKE_TOKEN_SPENDING: {
        defaultMessage: 'Revoke {displaySymbol} spending',
        id: 'TR_APPROVAL_REVOKE_TOKEN_SPENDING',
    },
    TR_APPROVAL_LIMIT: {
        defaultMessage: 'Limit',
        id: 'TR_APPROVAL_LIMIT',
    },
    TR_APPROVAL_NEW_LIMIT: {
        defaultMessage: 'New limit',
        id: 'TR_APPROVAL_NEW_LIMIT',
    },
    TR_APPROVAL_MODAL_APPROVE_BANNER: {
        defaultMessage:
            "You've approved this token, but the limit is too low. Increase it to continue.",
        id: 'TR_APPROVAL_MODAL_APPROVE_BANNER',
    },
    TR_APPROVAL_CURRENT_LIMIT: {
        defaultMessage: 'Current limit',
        id: 'TR_APPROVAL_CURRENT_LIMIT',
    },
    TR_APPROVAL_MODAL_REVOKE_BANNER: {
        defaultMessage:
            'The spending limit is too low. Revoke the current spending limit and approve a higher amount.',
        id: 'TR_APPROVAL_MODAL_REVOKE_BANNER',
    },
    TR_EXCHANGE_APPROVAL_FORM_REVOKE_BUTTON: {
        defaultMessage: 'Revoke approval',
        id: 'TR_EXCHANGE_APPROVAL_FORM_REVOKE_BUTTON',
    },
    TR_EXCHANGE_APPROVAL_FORM_MANAGE_BUTTON: {
        defaultMessage: 'Manage approval',
        id: 'TR_EXCHANGE_APPROVAL_FORM_MANAGE_BUTTON',
    },
    TR_EXCHANGE_ALLOWANCE_HEADING_UNLIMITED: {
        defaultMessage: '{provider} can spend any amount of {displaySymbol}',
        id: 'TR_EXCHANGE_ALLOWANCE_HEADING_UNLIMITED',
    },
    TR_EXCHANGE_ALLOWANCE_HEADING_ENOUGH: {
        defaultMessage: 'Your approval covers this swap',
        id: 'TR_EXCHANGE_ALLOWANCE_HEADING_ENOUGH',
    },
    TR_EXCHANGE_ALLOWANCE_HEADING_NONE: {
        defaultMessage: 'No approval yet',
        id: 'TR_EXCHANGE_ALLOWANCE_HEADING_NONE',
    },
    TR_EXCHANGE_ALLOWANCE_HEADING_TOO_LOW: {
        defaultMessage: 'Your approval is too low for this swap',
        id: 'TR_EXCHANGE_ALLOWANCE_HEADING_TOO_LOW',
    },
    TR_EXCHANGE_ALLOWANCE_HEADING_REVOKED: {
        defaultMessage: 'Approval revoked',
        id: 'TR_EXCHANGE_ALLOWANCE_HEADING_REVOKED',
    },
    TR_EXCHANGE_ALLOWANCE_NEXT_STEP_SWAP: {
        defaultMessage: 'Continue to swap. No new approval is needed.',
        id: 'TR_EXCHANGE_ALLOWANCE_NEXT_STEP_SWAP',
    },
    TR_EXCHANGE_ALLOWANCE_NEXT_STEP_APPROVE: {
        defaultMessage: 'Let the provider access your {displaySymbol} to process your swap.',
        id: 'TR_EXCHANGE_ALLOWANCE_NEXT_STEP_APPROVE',
    },
    TR_EXCHANGE_ALLOWANCE_NEXT_STEP_RESET: {
        defaultMessage:
            "{displaySymbol} doesn't allow increasing an existing approval. Revoke your current approval, then approve {needed}.",
        id: 'TR_EXCHANGE_ALLOWANCE_NEXT_STEP_RESET',
    },
    TR_EXCHANGE_ALLOWANCE_UNLIMITED_WARNING: {
        defaultMessage:
            'If {provider} is compromised, any {displaySymbol} in this account could be moved. Revoke the approval after your swap.',
        id: 'TR_EXCHANGE_ALLOWANCE_UNLIMITED_WARNING',
    },
    TR_EXCHANGE_ALLOWANCE_CONTINUE_SWAP: {
        defaultMessage: 'Continue swap',
        id: 'TR_EXCHANGE_ALLOWANCE_CONTINUE_SWAP',
    },
    TR_EXCHANGE_ALLOWANCE_APPROVED_AMOUNT: {
        defaultMessage: 'Approved amount',
        id: 'TR_EXCHANGE_ALLOWANCE_APPROVED_AMOUNT',
    },
    TR_EXCHANGE_ALLOWANCE_SOURCE: {
        defaultMessage: 'Source: {source}',
        id: 'TR_EXCHANGE_ALLOWANCE_SOURCE',
    },
    TR_EXCHANGE_ALLOWANCE_SOURCE_CHAIN: {
        defaultMessage: 'Blockchain',
        id: 'TR_EXCHANGE_ALLOWANCE_SOURCE_CHAIN',
    },
    TR_EXCHANGE_ALLOWANCE_SOURCE_PROVIDER: {
        defaultMessage: 'Provider',
        id: 'TR_EXCHANGE_ALLOWANCE_SOURCE_PROVIDER',
    },
    TR_EXCHANGE_ALLOWANCE_CHAIN_ERROR: {
        defaultMessage: 'Chain error: {message}',
        id: 'TR_EXCHANGE_ALLOWANCE_CHAIN_ERROR',
    },
    TR_EXCHANGE_APPROVAL_FORM_REFRESH_BUTTON: {
        defaultMessage: 'Refresh',
        id: 'TR_EXCHANGE_APPROVAL_FORM_REFRESH_BUTTON',
    },
    TR_EXCHANGE_APPROVAL_FORM_REVOKE_BANNER: {
        defaultMessage:
            'The approved amount is too low. To increase it, first revoke the current approval, then set a higher limit.',
        id: 'TR_EXCHANGE_APPROVAL_FORM_REVOKE_BANNER',
    },
    TR_EXCHANGE_APPROVAL_FORM_CONFIRMING_APPROVAL: {
        defaultMessage: 'Confirming approval...',
        id: 'TR_EXCHANGE_APPROVAL_FORM_CONFIRMING_APPROVAL',
    },
    TR_EXCHANGE_APPROVAL_FORM_REVOKING_APPROVAL: {
        defaultMessage: 'Revoking approval...',
        id: 'TR_EXCHANGE_APPROVAL_FORM_REVOKING_APPROVAL',
    },
    TR_EXCHANGE_APPROVAL_FORM_TRANSACTION_ID: {
        defaultMessage: 'Transaction ID:',
        id: 'TR_EXCHANGE_APPROVAL_FORM_TRANSACTION_ID',
    },
    TR_APPROVAL_VALUE_MINIMAL: {
        defaultMessage: '{value} {send}',
        id: 'TR_APPROVAL_VALUE_MINIMAL',
    },
    TR_APPROVAL_VALUE_MINIMAL_INFO: {
        defaultMessage:
            'Approve this amount for the provider. Valid until fully used or revoked. Then a new approval and network fee will be required.',
        id: 'TR_APPROVAL_VALUE_MINIMAL_INFO',
    },
    TR_APPROVAL_VALUE_INFINITE: {
        defaultMessage: 'Unlimited',
        id: 'TR_APPROVAL_VALUE_INFINITE',
    },
    TR_APPROVAL_VALUE_INFINITE_INFO: {
        defaultMessage:
            'Approve once and avoid future network fees. This provider can spend any amount until you revoke the approval.',
        id: 'TR_APPROVAL_VALUE_INFINITE_INFO',
    },
    TR_APPROVAL_VALUE_INFINITE_WARNING: {
        defaultMessage: 'If the provider is compromised, all your {send} may be taken.',
        id: 'TR_APPROVAL_VALUE_INFINITE_WARNING',
    },
    TR_APPROVAL_STEP_APPROVE_TITLE: {
        defaultMessage: 'Approve spending',
        id: 'TR_APPROVAL_STEP_APPROVE_TITLE',
    },
    TR_APPROVAL_STEP_APPROVE_DESCRIPTION: {
        defaultMessage: 'Let the provider use your {symbol} to process your swap.',
        id: 'TR_APPROVAL_STEP_APPROVE_DESCRIPTION',
    },
    TR_APPROVAL_STEP_INCREASE_TITLE: {
        defaultMessage: 'Increase approved limit',
        id: 'TR_APPROVAL_STEP_INCREASE_TITLE',
    },
    TR_APPROVAL_STEP_INCREASE_DESCRIPTION: {
        defaultMessage:
            'Your current limit is too low. Increase it so the provider can process your swap.',
        id: 'TR_APPROVAL_STEP_INCREASE_DESCRIPTION',
    },
    TR_APPROVAL_STEP_REVOKE_TITLE: {
        defaultMessage: 'Revoke approval spending',
        id: 'TR_APPROVAL_STEP_REVOKE_TITLE',
    },
    TR_APPROVAL_STEP_REVOKE_DESCRIPTION: {
        defaultMessage:
            'To swap more {symbol}, first revoke your current approval. {symbol} requires this before approving a higher limit.',
        id: 'TR_APPROVAL_STEP_REVOKE_DESCRIPTION',
    },
    TR_APPROVAL_STEP_DONE_APPROVE: {
        defaultMessage: 'Approval',
        id: 'TR_APPROVAL_STEP_DONE_APPROVE',
    },
    TR_APPROVAL_STEP_DONE_REVOKE: {
        defaultMessage: 'Revoke',
        id: 'TR_APPROVAL_STEP_DONE_REVOKE',
    },
    TR_APPROVAL_STEP_PENDING_HINT: {
        defaultMessage: "Don't leave yet. You'll sign the swap in a few seconds.",
        id: 'TR_APPROVAL_STEP_PENDING_HINT',
    },
    TR_APPROVAL_REQUIRED: {
        defaultMessage: 'Approval required',
        id: 'TR_APPROVAL_REQUIRED',
    },
    TR_APPROVAL_REQUIRED_TOOLTIP: {
        defaultMessage:
            "Approval gives the provider permission to use the {symbol} amount you choose. It's needed because you picked a decentralized exchange, which never holds your funds. Your {symbol} stays in your wallet until the swap.",
        id: 'TR_APPROVAL_REQUIRED_TOOLTIP',
    },
    TR_APPROVAL_LIMIT_MODAL_HEADING: {
        defaultMessage: 'Choose approval limit',
        id: 'TR_APPROVAL_LIMIT_MODAL_HEADING',
    },
    TR_APPROVAL_DATA: {
        defaultMessage: 'Approval transaction data',
        id: 'TR_APPROVAL_DATA',
    },
    TR_EXCHANGE_SWAP_SLIPPAGE_OFFERED: {
        defaultMessage: 'Swap offer amount',
        id: 'TR_EXCHANGE_SWAP_SLIPPAGE_OFFERED',
    },
    TR_EXCHANGE_SWAP_SLIPPAGE_AMOUNT: {
        defaultMessage: 'Maximum slippage',
        id: 'TR_EXCHANGE_SWAP_SLIPPAGE_AMOUNT',
    },
    TR_EXCHANGE_SWAP_SLIPPAGE_MINIMUM: {
        defaultMessage: 'Minimum received amount',
        id: 'TR_EXCHANGE_SWAP_SLIPPAGE_MINIMUM',
    },
    TR_EXCHANGE_SWAP_SLIPPAGE_INFO: {
        defaultMessage:
            "Exchange rates can change quickly, so the final amount you receive may differ from the offer—this is called slippage. Slippage tolerance sets the maximum difference you're willing to accept. A higher tolerance means your transaction is more likely to go through but you might get less than expected. A lower tolerance gives you a better rate but may cause the transaction to fail, and you'll still pay the transaction fee.",
        id: 'TR_EXCHANGE_SWAP_SLIPPAGE_INFO',
    },
    TR_EXCHANGE_SWAP_SLIPPAGE_NOT_SET: {
        defaultMessage: 'Enter your desired slippage.',
        id: 'TR_EXCHANGE_SWAP_SLIPPAGE_NOT_SET',
    },
    TR_EXCHANGE_SWAP_SLIPPAGE_NOT_NUMBER: {
        defaultMessage: 'Enter a number.',
        id: 'TR_EXCHANGE_SWAP_SLIPPAGE_NOT_NUMBER',
    },
    TR_EXCHANGE_SWAP_SLIPPAGE_NOT_IN_RANGE: {
        defaultMessage: 'Slippage must be between 0.01% and 50%',
        id: 'TR_EXCHANGE_SWAP_SLIPPAGE_NOT_IN_RANGE',
    },
    TR_TRADING_BRIDGE_SPEED: {
        defaultMessage: 'Bridge speed',
        id: 'TR_TRADING_BRIDGE_SPEED',
    },
    TR_TRADING_BRIDGE_SPEED_FAST: {
        defaultMessage: 'Fast',
        id: 'TR_TRADING_BRIDGE_SPEED_FAST',
    },
    TR_TRADING_BRIDGE_SPEED_FAST_DESC: {
        defaultMessage: 'Bridge sends {symbol} sooner for a small fee.',
        id: 'TR_TRADING_BRIDGE_SPEED_FAST_DESC',
    },
    TR_TRADING_BRIDGE_SPEED_STANDARD: {
        defaultMessage: 'Standard',
        id: 'TR_TRADING_BRIDGE_SPEED_STANDARD',
    },
    TR_TRADING_BRIDGE_SPEED_STANDARD_DESC: {
        defaultMessage: 'Bridge sends {symbol} after a short wait.',
        id: 'TR_TRADING_BRIDGE_SPEED_STANDARD_DESC',
    },
    TR_TRADING_BRIDGE_SPEED_FEE_FREE: {
        defaultMessage: 'Free',
        id: 'TR_TRADING_BRIDGE_SPEED_FEE_FREE',
    },
    TR_TRADING_BRIDGE_SPEED_FORWARDING_FEE_NOTE: {
        defaultMessage:
            "Circle also charges a {fee} forwarding fee, and it's already deducted from the amount you get.",
        id: 'TR_TRADING_BRIDGE_SPEED_FORWARDING_FEE_NOTE',
    },
    TR_EXCHANGE_SWAP_SLIPPAGE_ERROR: {
        defaultMessage: 'Failed to update slippage. Please try again.',
        id: 'TR_EXCHANGE_SWAP_SLIPPAGE_ERROR',
    },
    TR_EXCHANGE_CONFIRM_ON_TREZOR_SEND: {
        defaultMessage: 'Confirm on Trezor & send',
        id: 'TR_EXCHANGE_CONFIRM_ON_TREZOR_SEND',
    },
    TR_EXCHANGE_RECEIVING_ADDRESS_REQUIRED: {
        defaultMessage: 'Receive address is required',
        id: 'TR_EXCHANGE_RECEIVING_ADDRESS_REQUIRED',
    },
    TR_EXCHANGE_RECEIVING_ADDRESS_INVALID: {
        defaultMessage: 'Receive address is invalid',
        id: 'TR_EXCHANGE_RECEIVING_ADDRESS_INVALID',
    },
    TR_EXCHANGE_EXTRA_FIELD_SWITCH: {
        defaultMessage: 'Add {extraFieldName}',
        id: 'TR_EXCHANGE_EXTRA_FIELD_SWITCH',
    },
    TR_EXCHANGE_EXTRA_FIELD_REQUIRED: {
        defaultMessage: '{extraFieldName} is required',
        id: 'TR_EXCHANGE_EXTRA_FIELD_REQUIRED',
    },
    TR_EXCHANGE_EXTRA_FIELD_INVALID: {
        defaultMessage: '{extraFieldName} is invalid',
        id: 'TR_EXCHANGE_EXTRA_FIELD_INVALID',
    },
    TR_EXCHANGE_FIXED: {
        defaultMessage: 'Fixed-rate offer',
        id: 'TR_EXCHANGE_FIXED',
    },
    TR_EXCHANGE_FLOAT: {
        defaultMessage: 'Floating-rate offer',
        id: 'TR_EXCHANGE_FLOAT',
    },
    TR_EXCHANGE_DEX: {
        defaultMessage: 'DEX',
        id: 'TR_EXCHANGE_DEX',
    },
    TR_EXCHANGE_DECENTRALIZED_EXCHANGE: {
        defaultMessage: 'Decentralized exchange offer',
        id: 'TR_EXCHANGE_DECENTRALIZED_EXCHANGE',
    },
    TR_EXCHANGE_CEX: {
        defaultMessage: 'CEX',
        id: 'TR_EXCHANGE_CEX',
    },
    TR_EXCHANGE_CENTRALIZED_EXCHANGE: {
        defaultMessage: 'Centralized exchange offer',
        id: 'TR_EXCHANGE_CENTRALIZED_EXCHANGE',
    },
    TR_TRADING_EXCHANGE_FIXED_OFFERS_HEADING: {
        defaultMessage: 'Fixed-rate offers',
        id: 'TR_TRADING_EXCHANGE_FIXED_OFFERS_HEADING',
        dynamic: true,
    },
    TR_TRADING_EXCHANGE_FLOAT_OFFERS_HEADING: {
        defaultMessage: 'Floating-rate offers',
        id: 'TR_TRADING_EXCHANGE_FLOAT_OFFERS_HEADING',
        dynamic: true,
    },
    TR_TRADING_EXCHANGE_DEX_OFFERS_HEADING: {
        defaultMessage: 'DEX',
        id: 'TR_TRADING_EXCHANGE_DEX_OFFERS_HEADING',
        dynamic: true,
    },
    TR_TRADING_EXCHANGE_DEX_OFFERS_HEADING_TOOLTIP: {
        defaultMessage:
            'A decentralized exchange (DEX) allows you to trade crypto directly on the blockchain without the need for a central authority or intermediary.',
        id: 'TR_TRADING_EXCHANGE_DEX_OFFERS_HEADING_TOOLTIP',
        dynamic: true,
    },
    TR_TRADING_EXCHANGE_SIGN_BANNER_TITLE: {
        defaultMessage: "You're swapping with {provider}",
        id: 'TR_TRADING_EXCHANGE_SIGN_BANNER_TITLE',
    },
    TR_TRADING_EXCHANGE_SIGN_BANNER_POINT_1: {
        defaultMessage: 'Simply sign the order—no need to send transactions manually',
        id: 'TR_TRADING_EXCHANGE_SIGN_BANNER_POINT_1',
    },
    TR_TRADING_EXCHANGE_SIGN_BANNER_POINT_2: {
        defaultMessage: 'No gas fees—the smart contract handles everything for you',
        id: 'TR_TRADING_EXCHANGE_SIGN_BANNER_POINT_2',
    },
    TR_TRADING_EXCHANGE_SIGN_BANNER_POINT_3: {
        defaultMessage:
            'Your swap may be completed in multiple parts, depending on market conditions',
        id: 'TR_TRADING_EXCHANGE_SIGN_BANNER_POINT_3',
    },
    TR_INSTALLATION_FW_SLOW_TIP_BANNER: {
        id: 'TR_INSTALLATION_FW_SLOW_TIP_BANNER',
        defaultMessage:
            'Firmware installation is taking longer than expected. Try disconnecting other Bluetooth devices to improve speed.',
    },
    TR_SELL_STATUS_ERROR: {
        defaultMessage: 'Rejected',
        id: 'TR_SELL_STATUS_ERROR',
    },
    TR_SELL_STATUS_SUCCESS: {
        defaultMessage: 'Approved',
        id: 'TR_SELL_STATUS_SUCCESS',
    },
    TR_SELL_STATUS_PENDING: {
        defaultMessage: 'Pending',
        id: 'TR_SELL_STATUS_PENDING',
    },
    TR_REQUIRED_FIELD: {
        defaultMessage: 'Required',
        id: 'TR_REQUIRED_FIELD',
    },
    TR_SELL_MODAL_SECURITY_HEADER: {
        defaultMessage: 'Security first with your Trezor',
        id: 'TR_SELL_MODAL_SECURITY_HEADER',
        dynamic: true,
    },
    TR_SELL_BANK_ACCOUNT_STEP: {
        defaultMessage: 'Bank account',
        id: 'TR_SELL_BANK_ACCOUNT_STEP',
    },
    TR_SELL_CONFIRM_ON_TREZOR_SEND: {
        defaultMessage: 'Confirm on Trezor & send',
        id: 'TR_SELL_CONFIRM_ON_TREZOR_SEND',
    },
    TR_SELL_BANK_ACCOUNT_TOOLTIP: {
        defaultMessage: 'Bank accounts that you registered with your provider',
        id: 'TR_SELL_BANK_ACCOUNT_TOOLTIP',
    },
    TR_SELL_BANK_ACCOUNT_VERIFIED: {
        defaultMessage: 'Verified',
        id: 'TR_SELL_BANK_ACCOUNT_VERIFIED',
    },
    TR_SELL_BANK_ACCOUNT_NOT_VERIFIED: {
        defaultMessage: 'Not verified',
        id: 'TR_SELL_BANK_ACCOUNT_NOT_VERIFIED',
    },
    TR_SELL_ADD_BANK_ACCOUNT: {
        defaultMessage: 'Add bank account',
        id: 'TR_SELL_ADD_BANK_ACCOUNT',
    },
    TR_SELL_DETAIL_COMPLETE_TITLE: {
        defaultMessage: 'Sell complete',
        id: 'TR_SELL_DETAIL_COMPLETE_TITLE',
    },
    TR_SELL_DETAIL_COMPLETE_TEXT: {
        defaultMessage: 'Funds are in your account. View your sell in trade history.',
        id: 'TR_SELL_DETAIL_COMPLETE_TEXT',
    },
    TR_SELL_DETAIL_COMPLETE_BUTTON: {
        defaultMessage: 'Start new sell',
        id: 'TR_SELL_DETAIL_COMPLETE_BUTTON',
    },
    TR_SELL_DETAIL_FAILED_TITLE: {
        defaultMessage: 'Sell failed',
        id: 'TR_SELL_DETAIL_FAILED_TITLE',
    },
    TR_SELL_DETAIL_FAILED_TEXT: {
        defaultMessage: 'Your transaction failed or was rejected. The funds are in your account.',
        id: 'TR_SELL_DETAIL_FAILED_TEXT',
    },
    TR_SELL_DETAIL_FAILED_BUTTON: {
        defaultMessage: 'Start new sell',
        id: 'TR_SELL_DETAIL_FAILED_BUTTON',
    },
    TR_SELL_DETAIL_WAITING_FOR_SEND_CRYPTO: {
        defaultMessage: 'Waiting for {providerName}',
        id: 'TR_SELL_DETAIL_WAITING_FOR_SEND_CRYPTO',
    },
    TR_SELL_DETAIL_WAITING_FOR_SEND_CRYPTO_INFO: {
        defaultMessage: 'The send address is being generated.',
        id: 'TR_SELL_DETAIL_WAITING_FOR_SEND_CRYPTO_INFO',
    },
    TR_SELL_HEADER_TITLE: {
        defaultMessage: 'Your sell',
        id: 'TR_SELL_HEADER_TITLE',
    },
    TR_SELL_DETAIL_PROCESSING_TEXT: {
        defaultMessage:
            "Your rate is locked—you'll get exactly what you see. Once your sell is processed, {providerName} will send the funds to your account. You can check your account to see if they've arrived.",
        id: 'TR_SELL_DETAIL_PROCESSING_TEXT',
    },
    TR_BUY_STATUS_PENDING: {
        defaultMessage: 'Pending',
        id: 'TR_BUY_STATUS_PENDING',
    },
    TR_TRADING_TERMS: {
        id: 'TR_TRADING_TERMS',
        defaultMessage:
            "This service is provided and governed by <comp>{provider}</comp>'s Terms & Conditions. Trezor isn't involved.",
    },
    TR_TRADING_TERMS_NO_PROVIDER: {
        id: 'TR_TRADING_TERMS_NO_PROVIDER',
        defaultMessage:
            "This service is provided and governed by the provider’s Terms & Conditions. Trezor isn't involved.",
    },
    TR_BUY_MODAL_SECURITY_HEADER: {
        defaultMessage: 'Security first with your Trezor',
        id: 'TR_BUY_MODAL_SECURITY_HEADER',
        dynamic: true,
    },
    TR_BUY_VALIDATION_ERROR_MINIMUM_CRYPTO: {
        defaultMessage: 'Minimum is {minimum}',
        id: 'TR_BUY_VALIDATION_ERROR_MINIMUM_CRYPTO',
    },
    TR_BUY_VALIDATION_ERROR_MAXIMUM_CRYPTO: {
        defaultMessage: 'Maximum is {maximum}',
        id: 'TR_BUY_VALIDATION_ERROR_MAXIMUM_CRYPTO',
    },
    TR_BUY_VALIDATION_ERROR_MINIMUM_FIAT: {
        defaultMessage: 'Minimum is {minimum} {currency}',
        id: 'TR_BUY_VALIDATION_ERROR_MINIMUM_FIAT',
    },
    TR_BUY_VALIDATION_ERROR_MAXIMUM_FIAT: {
        defaultMessage: 'Maximum is {maximum} {currency}',
        id: 'TR_BUY_VALIDATION_ERROR_MAXIMUM_FIAT',
    },
    TR_STAKING_VALIDATION_ERROR_NOT_ENOUGH_FOR_FEES_CRYPTO: {
        defaultMessage:
            "Your balance meets the minimum requirement, but it's not enough to cover network fees. You're short by {missingAmount}.",
        id: 'TR_STAKING_VALIDATION_ERROR_NOT_ENOUGH_FOR_FEES_CRYPTO',
    },
    TR_STAKING_VALIDATION_ERROR_NOT_ENOUGH_FOR_FEES_FIAT: {
        defaultMessage:
            "Your balance meets the minimum requirement, but it's not enough to cover network fees. You're short by {missingAmount} {currency}.",
        id: 'TR_STAKING_VALIDATION_ERROR_NOT_ENOUGH_FOR_FEES_FIAT',
    },
    TR_BUY_STATUS_PENDING_GO_TO_GATEWAY: {
        defaultMessage: 'Pending',
        id: 'TR_BUY_STATUS_PENDING_GO_TO_GATEWAY',
    },
    TR_BUY_STATUS_ACTION_REQUIRED: {
        defaultMessage: 'Action required',
        id: 'TR_BUY_STATUS_ACTION_REQUIRED',
    },
    TR_BUY_STATUS_ERROR: {
        defaultMessage: 'Rejected',
        id: 'TR_BUY_STATUS_ERROR',
    },
    TR_BUY_STATUS_SUCCESS: {
        defaultMessage: 'Approved',
        id: 'TR_BUY_STATUS_SUCCESS',
    },
    TR_BUY_BUY: {
        defaultMessage: 'Buy',
        id: 'TR_BUY_BUY',
    },
    TR_BUY_PROVIDER: {
        defaultMessage: 'Provider',
        id: 'TR_BUY_PROVIDER',
    },
    TR_ESTIMATED_TIME: {
        defaultMessage: 'Estimated time',
        id: 'TR_ESTIMATED_TIME',
    },
    TR_TRADE_ID: {
        defaultMessage: 'Trade ID',
        id: 'TR_TRADE_ID',
    },
    TR_TRADING_PROCESSING_SUPPORT: {
        defaultMessage: "Need help? Reach out to <link>{providerName}'s support</link>.",
        id: 'TR_TRADING_PROCESSING_SUPPORT',
    },
    TR_BUY_HEADER_TITLE: {
        defaultMessage: 'Your buy',
        id: 'TR_BUY_HEADER_TITLE',
    },
    TR_BUY_RECEIVING_ADDRESS: {
        defaultMessage: 'Receive address',
        id: 'TR_BUY_RECEIVING_ADDRESS',
    },
    TR_BUY_RECEIVING_ACCOUNT: {
        defaultMessage: 'Receive account',
        id: 'TR_BUY_RECEIVING_ACCOUNT',
    },
    TR_BUY_DETAIL_COMPLETE_TITLE: {
        defaultMessage: 'Buy complete',
        id: 'TR_BUY_DETAIL_COMPLETE_TITLE',
    },
    TR_BUY_DETAIL_COMPLETE_TEXT: {
        defaultMessage: 'Funds are in your account. View your buy in trade history.',
        id: 'TR_BUY_DETAIL_COMPLETE_TEXT',
    },
    TR_BUY_DETAIL_COMPLETE_BUTTON: {
        defaultMessage: 'Start new buy',
        id: 'TR_BUY_DETAIL_COMPLETE_BUTTON',
    },
    TR_BUY_DETAIL_FAILED_TITLE: {
        defaultMessage: 'Buy failed',
        id: 'TR_BUY_DETAIL_FAILED_TITLE',
    },
    TR_BUY_DETAIL_FAILED_TEXT: {
        defaultMessage:
            "Your transaction failed or was rejected. Your payment method hasn't been charged.",
        id: 'TR_BUY_DETAIL_FAILED_TEXT',
    },
    TR_BUY_DETAIL_FAILED_BUTTON: {
        defaultMessage: 'Start new buy',
        id: 'TR_BUY_DETAIL_FAILED_BUTTON',
    },
    TR_BUY_DETAIL_SUBMITTED_TEXT: {
        defaultMessage: "Click to complete your details on the provider's website.",
        id: 'TR_BUY_DETAIL_SUBMITTED_TEXT',
    },
    TR_BUY_DETAIL_WAITING_FOR_USER_TITLE: {
        defaultMessage: 'Complete your transaction',
        id: 'TR_BUY_DETAIL_WAITING_FOR_USER_TITLE',
    },
    TR_BUY_DETAIL_PAYMENT_SUCCESSFUL_TITLE: {
        defaultMessage: 'Payment successful',
        id: 'TR_BUY_DETAIL_PAYMENT_SUCCESSFUL_TITLE',
    },
    TR_BUY_DETAIL_WAITING_FOR_USER_TEXT: {
        defaultMessage:
            '{providerName} needs some final details to finish this transaction. Visit their site to proceed.',
        id: 'TR_BUY_DETAIL_WAITING_FOR_USER_TEXT',
    },
    TR_BUY_DETAIL_PAYMENT_INTERRUPTION_TITLE: {
        defaultMessage: "Left the provider's website before paying?",
        id: 'TR_BUY_DETAIL_PAYMENT_INTERRUPTION_TITLE',
    },
    TR_BUY_DETAIL_PAYMENT_INTERRUPTION_TEXT: {
        defaultMessage: "You haven't been charged. Go back to start a new trade.",
        id: 'TR_BUY_DETAIL_PAYMENT_INTERRUPTION_TEXT',
    },
    TR_BUY_SELL_OFFERS_EMPTY: {
        defaultMessage: 'Select your assets and amount to search for your best offer.',
        id: 'TR_BUY_SELL_OFFERS_EMPTY',
    },
    TR_TRADING_UNKNOWN_PROVIDER: {
        defaultMessage: 'Unknown provider',
        id: 'TR_TRADING_UNKNOWN_PROVIDER',
    },
    TR_TRADING_YOU_WILL_GET: {
        defaultMessage: "You'll get",
        id: 'TR_TRADING_YOU_WILL_GET',
    },
    TR_TRADING_YOU_WILL_PAY: {
        defaultMessage: "You'll pay",
        id: 'TR_TRADING_YOU_WILL_PAY',
    },
    TR_TRADING_SHOW_OFFERS: {
        defaultMessage: 'Compare offers',
        id: 'TR_TRADING_SHOW_OFFERS',
    },
    TR_TRADING_PROVIDER_FILTER_ALL: {
        defaultMessage: 'All providers',
        id: 'TR_TRADING_PROVIDER_FILTER_ALL',
    },
    TR_TRADING_PROVIDER_FILTER_CENTRALIZED: {
        defaultMessage: 'Centralized',
        id: 'TR_TRADING_PROVIDER_FILTER_CENTRALIZED',
    },
    TR_TRADING_PROVIDER_FILTER_DECENTRALIZED: {
        defaultMessage: 'Decentralized',
        id: 'TR_TRADING_PROVIDER_FILTER_DECENTRALIZED',
    },
    TR_TRADING_LAST_TRANSACTIONS: {
        defaultMessage: 'Trade history',
        id: 'TR_TRADING_LAST_TRANSACTIONS',
    },
    TR_TRADING_TRADE_DETAIL: {
        defaultMessage: 'Trade detail',
        id: 'TR_TRADING_TRADE_DETAIL',
    },
    TR_TRADING_PAYMENT_METHOD: {
        defaultMessage: 'Payment method',
        id: 'TR_TRADING_PAYMENT_METHOD',
    },
    TR_TRADING_RECEIVE_METHOD: {
        defaultMessage: 'Payout method',
        id: 'TR_TRADING_RECEIVE_METHOD',
    },
    TR_TRADING_YOU_BUY: {
        defaultMessage: 'You buy',
        id: 'TR_TRADING_YOU_BUY',
    },
    TR_TRADING_YOU_SELL: {
        defaultMessage: 'You sell',
        id: 'TR_TRADING_YOU_SELL',
    },
    TR_TRADING_YOU_PAY: {
        defaultMessage: 'You pay',
        id: 'TR_TRADING_YOU_PAY',
    },
    TR_TRADING_YOU_GET: {
        defaultMessage: 'You get',
        id: 'TR_TRADING_YOU_GET',
    },
    TR_TRADING_SWITCH_ASSETS: {
        defaultMessage: 'Switch assets',
        id: 'TR_TRADING_SWITCH_ASSETS',
    },
    TR_TRADING_SWITCH_ASSETS_INACTIVE_NETWORK_TITLE: {
        defaultMessage: 'Pay with another asset',
        id: 'TR_TRADING_SWITCH_ASSETS_INACTIVE_NETWORK_TITLE',
    },
    TR_TRADING_SWITCH_ASSETS_INACTIVE_NETWORK_DESCRIPTION: {
        defaultMessage: 'To pay with it, turn on {network} first so Suite can check your balance.',
        id: 'TR_TRADING_SWITCH_ASSETS_INACTIVE_NETWORK_DESCRIPTION',
    },
    TR_TRADING_SWAP_RECEIVE_AMOUNT_TOOLTIP: {
        defaultMessage: "For now, swaps only let you enter the amount you're paying.",
        id: 'TR_TRADING_SWAP_RECEIVE_AMOUNT_TOOLTIP',
    },
    TR_TRADING_REVIEW_SWAP: {
        defaultMessage: 'Review your swap',
        id: 'TR_TRADING_REVIEW_SWAP',
    },
    TR_TRADING_QUOTE_EXPIRED_TITLE: {
        defaultMessage: 'Quote expired',
        id: 'TR_TRADING_QUOTE_EXPIRED_TITLE',
    },
    TR_TRADING_REFRESH_TRANSACTION: {
        defaultMessage: 'Refresh transaction',
        id: 'TR_TRADING_REFRESH_TRANSACTION',
    },
    TR_TRADING_REFRESH_TRANSACTION_FAILED: {
        defaultMessage: "The transaction couldn't be refreshed. Go back and get a new quote.",
        id: 'TR_TRADING_REFRESH_TRANSACTION_FAILED',
    },
    TR_TRADING_SIMULATING: {
        defaultMessage: 'Simulating transaction',
        id: 'TR_TRADING_SIMULATING',
    },
    TR_TRADING_CONTINUE_ANYWAY: {
        defaultMessage: 'Continue anyway',
        id: 'TR_TRADING_CONTINUE_ANYWAY',
    },
    TR_TRADING_BACK_TO_TRADE_FORM: {
        defaultMessage: 'Back to trade form',
        id: 'TR_TRADING_BACK_TO_TRADE_FORM',
    },
    TR_TRADING_PRICE_IMPACT_TITLE: {
        defaultMessage: "You'll lose {percent} in value",
        id: 'TR_TRADING_PRICE_IMPACT_TITLE',
    },
    TR_TRADING_PRICE_IMPACT_DESCRIPTION: {
        defaultMessage:
            'Low market liquidity is affecting this swap. Try another provider or wait for the market to stabilize.',
        id: 'TR_TRADING_PRICE_IMPACT_DESCRIPTION',
    },
    TR_TRADING_HIGH_RISK_SWAP_TITLE: {
        defaultMessage: 'High-risk swap detected',
        id: 'TR_TRADING_HIGH_RISK_SWAP_TITLE',
    },
    TR_TRADING_HIGH_RISK_SWAP_DESCRIPTION: {
        defaultMessage:
            "This swap was flagged as unsafe. The provider's contract interaction may put your funds at risk. Choose another provider.",
        id: 'TR_TRADING_HIGH_RISK_SWAP_DESCRIPTION',
    },
    TR_TRADING_SLIPPAGE_TOO_LOW_TITLE: {
        defaultMessage: 'Slippage is too low',
        id: 'TR_TRADING_SLIPPAGE_TOO_LOW_TITLE',
    },
    TR_TRADING_SLIPPAGE_TOO_LOW_DESCRIPTION: {
        defaultMessage:
            'This swap might fail with your current slippage. Your funds are safe, but the network fee won’t be refunded. Increase slippage or choose another provider.',
        id: 'TR_TRADING_SLIPPAGE_TOO_LOW_DESCRIPTION',
    },
    TR_TRADING_COUNTRY: {
        defaultMessage: 'Country of residence',
        id: 'TR_TRADING_COUNTRY',
    },
    TR_SEARCH_COUNTRY_PLACEHOLDER: {
        defaultMessage: 'Search country',
        id: 'TR_SEARCH_COUNTRY_PLACEHOLDER',
    },
    TR_TRADING_COUNTRY_NOT_FOUND: {
        defaultMessage: 'Country not found',
        id: 'TR_TRADING_COUNTRY_NOT_FOUND',
    },
    TR_TRADING_COUNTRY_NOT_FOUND_DESCRIPTION: {
        defaultMessage: 'Check the spelling or select from the list.',
        id: 'TR_TRADING_COUNTRY_NOT_FOUND_DESCRIPTION',
    },
    TR_TRADING_COUNTRY_SUBDIVISION: {
        defaultMessage: 'State of residence',
        id: 'TR_TRADING_COUNTRY_SUBDIVISION',
    },
    TR_SEARCH_COUNTRY_SUBDIVISION_PLACEHOLDER: {
        defaultMessage: 'Search state',
        id: 'TR_SEARCH_COUNTRY_SUBDIVISION_PLACEHOLDER',
    },
    TR_TRADING_COUNTRY_SUBDIVISION_NOT_FOUND: {
        defaultMessage: 'State not found',
        id: 'TR_TRADING_COUNTRY_SUBDIVISION_NOT_FOUND',
    },
    TR_TRADING_COUNTRY_SUBDIVISION_NOT_SELECTED: {
        defaultMessage: 'Not selected',
        id: 'TR_TRADING_COUNTRY_SUBDIVISION_NOT_SELECTED',
    },
    TR_TRADING_COUNTRY_WORLD: {
        defaultMessage: 'Worldwide',
        id: 'TR_TRADING_COUNTRY_WORLD',
    },
    TR_TRADING_SUBDIVISION_REQUIRED_FOR_OFFERS: {
        defaultMessage: 'To see available offers, select your state of residence.',
        id: 'TR_TRADING_SUBDIVISION_REQUIRED_FOR_OFFERS',
    },
    TR_TRADING_FEES_CALCULATION_DISCLAIMER: {
        defaultMessage: 'See how fees are calculated.',
        id: 'TR_TRADING_FEES_CALCULATION_DISCLAIMER',
    },
    TR_HOW_TRADING_WORKS_SHORT: {
        defaultMessage: 'How trading works',
        id: 'TR_HOW_TRADING_WORKS_SHORT',
    },
    TR_HOW_TRADING_WORKS: {
        defaultMessage: 'How trading with Trezor works',
        id: 'TR_HOW_TRADING_WORKS',
    },
    TR_HOW_TRADING_COMPARES_PROVIDERS: {
        defaultMessage: 'Trezor compares trusted providers to find the best offer',
        id: 'TR_HOW_TRADING_COMPARES_PROVIDERS',
    },
    TR_HOW_TRADING_LOCATION_OFFERS: {
        defaultMessage: 'Providers only use your location to show relevant offers',
        id: 'TR_HOW_TRADING_LOCATION_OFFERS',
    },
    TR_HOW_TRADING_PRIVACY_KYC: {
        defaultMessage: 'Trezor never sees your payment or KYC data',
        id: 'TR_HOW_TRADING_PRIVACY_KYC',
    },
    TR_HOW_TRADING_PRIVACY_KYC_SUBTEXT: {
        defaultMessage: "It's shared only with the provider if you complete your trade.",
        id: 'TR_HOW_TRADING_PRIVACY_KYC_SUBTEXT',
    },
    TR_HOW_TRADING_TERMS_OF_USE: {
        defaultMessage: "Trezor's Terms of Use",
        id: 'TR_HOW_TRADING_TERMS_OF_USE',
    },
    TR_TRADING_NETWORK_FEE: {
        defaultMessage: 'Network fee',
        id: 'TR_TRADING_NETWORK_FEE',
    },
    TR_TRADING_NETWORK_FEE_MODAL_DESC: {
        defaultMessage: 'Paid to the network that processes your transaction, not to Trezor.',
        id: 'TR_TRADING_NETWORK_FEE_MODAL_DESC',
    },
    TR_TRADING_NETWORK_FEE_MODAL_NOT_ENOUGH_FUNDS: {
        defaultMessage: 'Not enough {networkDisplaySymbol} for the network fee',
        id: 'TR_TRADING_NETWORK_FEE_MODAL_NOT_ENOUGH_FUNDS',
    },
    TR_TRADING_NETWORK_FEE_MODAL_NOT_ENOUGH_FUNDS_DESC: {
        defaultMessage: 'Select a lower fee, or go back and reduce the send amount.',
        id: 'TR_TRADING_NETWORK_FEE_MODAL_NOT_ENOUGH_FUNDS_DESC',
    },
    TR_TRADING_FEE_ESTIMATE_FAILED: {
        defaultMessage: "We couldn't estimate the network fee.",
        id: 'TR_TRADING_FEE_ESTIMATE_FAILED',
    },
    TR_TRADING_TRADE_HISTORY_TAB_ALL: {
        defaultMessage: 'All trades',
        id: 'TR_TRADING_TRADE_HISTORY_TAB_ALL',
    },
    TR_TRADING_TRADE_HISTORY_TAB_SWAPS: {
        defaultMessage: 'Swaps',
        id: 'TR_TRADING_TRADE_HISTORY_TAB_SWAPS',
    },
    TR_TRADING_TRADE_HISTORY_TAB_BUYS: {
        defaultMessage: 'Buys',
        id: 'TR_TRADING_TRADE_HISTORY_TAB_BUYS',
    },
    TR_TRADING_TRADE_HISTORY_TAB_SELLS: {
        defaultMessage: 'Sells',
        id: 'TR_TRADING_TRADE_HISTORY_TAB_SELLS',
    },
    TR_TRADING_TRADE_HISTORY_EMPTY_TITLE: {
        defaultMessage: 'No trades yet',
        id: 'TR_TRADING_TRADE_HISTORY_EMPTY_TITLE',
    },
    TR_TRADING_TRADE_HISTORY_EMPTY_DESCRIPTION: {
        defaultMessage: 'Your trades will appear here and you can track their status.',
        id: 'TR_TRADING_TRADE_HISTORY_EMPTY_DESCRIPTION',
    },
    TR_TRADING_TRADE_HISTORY_EMPTY_BUTTON: {
        defaultMessage: 'Back to trade form',
        id: 'TR_TRADING_TRADE_HISTORY_EMPTY_BUTTON',
    },
    TR_TRADING_TRADE_HISTORY_NO_SWAPS: {
        defaultMessage: 'No swaps yet',
        id: 'TR_TRADING_TRADE_HISTORY_NO_SWAPS',
    },
    TR_TRADING_TRADE_HISTORY_NO_BUYS: {
        defaultMessage: 'No buys yet',
        id: 'TR_TRADING_TRADE_HISTORY_NO_BUYS',
    },
    TR_TRADING_TRADE_HISTORY_NO_SELLS: {
        defaultMessage: 'No sells yet',
        id: 'TR_TRADING_TRADE_HISTORY_NO_SELLS',
    },
    TR_TRADING_TRADE_HISTORY_SHOW_ALL: {
        defaultMessage: 'Show all trades',
        id: 'TR_TRADING_TRADE_HISTORY_SHOW_ALL',
    },
    TR_TRADING_TRADE_HISTORY_EXPORT_BUTTON: {
        defaultMessage: 'Export trades',
        id: 'TR_TRADING_TRADE_HISTORY_EXPORT_BUTTON',
    },
    TR_TRADING_TRADE_HISTORY_EXPORT_TOOLTIP: {
        defaultMessage: 'Downloads a CSV file with all your trades',
        id: 'TR_TRADING_TRADE_HISTORY_EXPORT_TOOLTIP',
    },
    TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_ORDER_ID: {
        defaultMessage: 'Trade ID',
        id: 'TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_ORDER_ID',
    },
    TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_DATE: {
        defaultMessage: 'Date and time',
        id: 'TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_DATE',
    },
    TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_TYPE: {
        defaultMessage: 'Type',
        id: 'TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_TYPE',
    },
    TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_SPENT_AMOUNT: {
        defaultMessage: 'Spent amount',
        id: 'TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_SPENT_AMOUNT',
    },
    TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_SPEND_TICKER: {
        defaultMessage: 'Spend ticker',
        id: 'TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_SPEND_TICKER',
    },
    TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_SPEND_NETWORK: {
        defaultMessage: 'Spend network',
        id: 'TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_SPEND_NETWORK',
    },
    TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_SPEND_TRANSACTION_ID: {
        defaultMessage: 'Spend transaction ID',
        id: 'TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_SPEND_TRANSACTION_ID',
    },
    TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_RECEIVE_AMOUNT: {
        defaultMessage: 'Receive amount',
        id: 'TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_RECEIVE_AMOUNT',
    },
    TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_RECEIVE_TICKER: {
        defaultMessage: 'Receive ticker',
        id: 'TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_RECEIVE_TICKER',
    },
    TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_RECEIVE_NETWORK: {
        defaultMessage: 'Receive network',
        id: 'TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_RECEIVE_NETWORK',
    },
    TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_PROVIDER: {
        defaultMessage: 'Provider',
        id: 'TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_PROVIDER',
    },
    TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_STATUS: {
        defaultMessage: 'Status',
        id: 'TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_STATUS',
    },
    TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_RECEIVE_TRANSACTION_ID: {
        defaultMessage: 'Receive transaction ID',
        id: 'TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_RECEIVE_TRANSACTION_ID',
    },
    TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_PAYMENT_ID: {
        defaultMessage: 'Payment ID',
        id: 'TR_TRADING_TRADE_HISTORY_EXPORT_COLUMN_PAYMENT_ID',
    },
    TR_ENTER_AMOUNT_IN: {
        defaultMessage: 'Enter in {currency}',
        id: 'TR_ENTER_AMOUNT_IN',
    },
    TR_TRADING_SELL: {
        id: 'TR_TRADING_SELL',
        defaultMessage: 'Sell',
    },
    TR_TRADING_BUY_VIA: {
        id: 'TR_TRADING_BUY_VIA',
        defaultMessage: 'Buy with {providerName}',
    },
    TR_TRADING_BUY_CONFIRM_TITLE: {
        id: 'TR_TRADING_BUY_CONFIRM_TITLE',
        defaultMessage: 'Complete your buy with {providerName}',
    },
    TR_TRADING_BUY_CONFIRM_DESCRIPTION: {
        id: 'TR_TRADING_BUY_CONFIRM_DESCRIPTION',
        defaultMessage: "You'll be redirected to the provider's website to finish the payment.",
    },
    TR_TRADING_SELL_VIA: {
        id: 'TR_TRADING_SELL_VIA',
        defaultMessage: 'Sell with {providerName}',
    },
    TR_TRADING_SELL_CONFIRM_TITLE: {
        id: 'TR_TRADING_SELL_CONFIRM_TITLE',
        defaultMessage: 'Continue your sell on {providerName}',
    },
    TR_TRADING_SELL_CONFIRM_DESCRIPTION: {
        id: 'TR_TRADING_SELL_CONFIRM_DESCRIPTION',
        defaultMessage:
            'Complete all the steps on the {providerName} website, then return here to confirm the transaction on your Trezor.',
    },
    TR_TRADING_SELL_SEND_TITLE: {
        id: 'TR_TRADING_SELL_SEND_TITLE',
        defaultMessage: 'Send your {displaySymbol} to {providerName}',
    },
    TR_TRADING_SELL_SEND_DESCRIPTION: {
        id: 'TR_TRADING_SELL_SEND_DESCRIPTION',
        defaultMessage: 'Check the amount and address on your Trezor before confirming.',
    },
    TR_TRADING_KYC_REQUIRED_WARNING: {
        id: 'TR_TRADING_KYC_REQUIRED_WARNING',
        defaultMessage: 'KYC is required',
    },
    TR_TRADING_RATE: {
        id: 'TR_TRADING_RATE',
        defaultMessage: 'Rate',
    },
    TR_TRADING_LESS_TO_RECEIVE_THAN_REQUESTED: {
        id: 'TR_TRADING_LESS_TO_RECEIVE_THAN_REQUESTED',
        defaultMessage: '{percent} less to receive than requested ({amount})',
    },
    TR_TRADING_FIX_RATE_DESCRIPTION: {
        id: 'TR_TRADING_FIX_RATE_DESCRIPTION',
        defaultMessage: 'Lock in your rate for 15 minutes by paying a higher fee.',
    },
    TR_TRADING_FLOATING_RATE_DESCRIPTION: {
        id: 'TR_TRADING_FLOATING_RATE_DESCRIPTION',
        defaultMessage: 'Get an estimated rate that may adjust with real-time market changes.',
    },
    TR_TRADING_CEX_TOOLTIP: {
        id: 'TR_TRADING_CEX_TOOLTIP',
        defaultMessage: 'Centralized exchange',
    },
    TR_TRADING_DEX_TOOLTIP: {
        id: 'TR_TRADING_DEX_TOOLTIP',
        defaultMessage: 'Decentralized exchange',
    },
    TR_TRADING_NO_METHODS_AVAILABLE: {
        defaultMessage: 'No payout methods',
        id: 'TR_TRADING_NO_METHODS_AVAILABLE',
    },
    TR_TRADING_SWAP_AMOUNT: {
        defaultMessage: 'Swap amount',
        id: 'TR_TRADING_SWAP_AMOUNT',
    },
    TR_TRADING_KYC_POLICY: {
        defaultMessage: 'KYC policy',
        id: 'TR_TRADING_KYC_POLICY',
    },
    TR_TRADING_KYC_REQUIRED: {
        defaultMessage: 'KYC is required',
        id: 'TR_TRADING_KYC_REQUIRED',
    },
    TR_TRADING_KYC_NO_REFUND: {
        defaultMessage: 'KYC may be required in exceptional cases.',
        id: 'TR_TRADING_KYC_NO_REFUND',
    },
    TR_TRADING_KYC_YES_REFUND: {
        defaultMessage: 'KYC may be required in exceptional cases.',
        id: 'TR_TRADING_KYC_YES_REFUND',
    },
    TR_TRADING_KYC_NO_KYC: {
        defaultMessage: 'KYC is never required. Exceptional cases are automatically refunded.',
        id: 'TR_TRADING_KYC_NO_KYC',
    },
    TR_TRADING_KYC_NO_KYC_LABEL: {
        defaultMessage: 'No KYC',
        id: 'TR_TRADING_KYC_NO_KYC_LABEL',
    },
    TR_TRADING_KYC_NO_IDENTITY_VERIFICATION: {
        defaultMessage: 'No identity verification (KYC).',
        id: 'TR_TRADING_KYC_NO_IDENTITY_VERIFICATION',
    },
    TR_TRADING_SWAP: {
        defaultMessage: 'Swap',
        id: 'TR_TRADING_SWAP',
    },
    TR_TRADING_SWAP_UNAVAILABLE: {
        defaultMessage: 'Swap unavailable',
        id: 'TR_TRADING_SWAP_UNAVAILABLE',
    },
    TR_TRADING_OTC_INFO_BUY: {
        defaultMessage:
            'For purchases over {minimumFiat} {fiatSymbol}, consider using our OTC partners:',
        id: 'TR_TRADING_OTC_INFO_BUY',
    },
    TR_TRADING_OTC_INFO_SELL: {
        defaultMessage:
            'For sales over {minimumFiat} {fiatSymbol}, consider using our OTC partners:',
        id: 'TR_TRADING_OTC_INFO_SELL',
    },
    TR_TRADING_OTC_LINK_BUY: {
        defaultMessage: 'Buy with Concierge',
        id: 'TR_TRADING_OTC_LINK_BUY',
    },
    TR_TRADING_OTC_LINK_SELL: {
        defaultMessage: 'Sell with Concierge',
        id: 'TR_TRADING_OTC_LINK_SELL',
    },
    TR_TRADING_PROVIDER: {
        defaultMessage: 'Provider',
        id: 'TR_TRADING_PROVIDER',
    },
    TR_TRADING_INTENT: {
        defaultMessage: 'Intent',
        id: 'TR_TRADING_INTENT',
    },
    TR_TRADING_INTENT_SWAP: {
        defaultMessage: 'Swap',
        id: 'TR_TRADING_INTENT_SWAP',
    },
    TR_RECIPIENT: {
        defaultMessage: 'Recipient',
        id: 'TR_RECIPIENT',
    },
    TR_CONTRACT: {
        defaultMessage: 'Contract',
        id: 'TR_CONTRACT',
    },
    TR_NETWORK_FEE: {
        defaultMessage: 'Network fee',
        id: 'TR_NETWORK_FEE',
    },
    TR_TRADING_PROVIDERS: {
        defaultMessage: 'Providers',
        id: 'TR_TRADING_PROVIDERS',
    },
    TR_TRADING_NO_PROVIDERS_AVAILABLE: {
        defaultMessage: 'No providers available for this country.',
        id: 'TR_TRADING_NO_PROVIDERS_AVAILABLE',
    },
    TR_TRADING_RECEIVE_SELECT_ACCOUNT: {
        defaultMessage: 'Select account',
        id: 'TR_TRADING_RECEIVE_SELECT_ACCOUNT',
    },
    TR_TRADING_RECEIVE_ADD_ACCOUNT: {
        defaultMessage: 'Add account',
        id: 'TR_TRADING_RECEIVE_ADD_ACCOUNT',
    },
    TR_TRADING_RECEIVE_USE_EXTERNAL_ACCOUNT: {
        defaultMessage: 'Use external account',
        id: 'TR_TRADING_RECEIVE_USE_EXTERNAL_ACCOUNT',
    },
    TR_TRADING_RECEIVE_NO_ACCOUNT_TITLE: {
        defaultMessage: 'No account',
        id: 'TR_TRADING_RECEIVE_NO_ACCOUNT_TITLE',
    },
    TR_TRADING_RECEIVE_NO_ACCOUNT_TEXT: {
        defaultMessage: 'No account found for the selected asset.',
        id: 'TR_TRADING_RECEIVE_NO_ACCOUNT_TEXT',
    },
    TR_TRADING_RECEIVE_ADDRESS_NOT_FOUND_TITLE: {
        defaultMessage: 'Address not found',
        id: 'TR_TRADING_RECEIVE_ADDRESS_NOT_FOUND_TITLE',
    },
    TR_TRADING_RECEIVE_ADDRESS_NOT_FOUND_TEXT: {
        defaultMessage: 'Check the address or browse the list to select an option.',
        id: 'TR_TRADING_RECEIVE_ADDRESS_NOT_FOUND_TEXT',
    },
    TR_TRADING_RECEIVE_EXTERNAL_ADDRESS_TITLE: {
        defaultMessage: 'Enter external address',
        id: 'TR_TRADING_RECEIVE_EXTERNAL_ADDRESS_TITLE',
    },
    TR_TRADING_RECEIVE_EXTERNAL_ADDRESS_WARNING_TITLE: {
        defaultMessage: 'Check the address carefully.',
        id: 'TR_TRADING_RECEIVE_EXTERNAL_ADDRESS_WARNING_TITLE',
    },
    TR_TRADING_RECEIVE_EXTERNAL_ADDRESS_WARNING_TEXT: {
        defaultMessage:
            "External address balances won't appear in Trezor Suite. We can't recover funds sent to the wrong address.",
        id: 'TR_TRADING_RECEIVE_EXTERNAL_ADDRESS_WARNING_TEXT',
    },
    TR_TRADING_RECEIVE_EXTERNAL_ADDRESS_LABEL: {
        defaultMessage: 'Your external address',
        id: 'TR_TRADING_RECEIVE_EXTERNAL_ADDRESS_LABEL',
    },
    TR_TRADING_RECEIVE_ADDRESS_NEW_ADDRESS: {
        defaultMessage: 'New address',
        id: 'TR_TRADING_RECEIVE_ADDRESS_NEW_ADDRESS',
    },
    TR_TRADING_RECEIVE_ADDRESS_USED_ADDRESSES: {
        defaultMessage: 'Used addresses',
        id: 'TR_TRADING_RECEIVE_ADDRESS_USED_ADDRESSES',
    },
    TR_TRADING_EXCHANGE_TYPE: {
        defaultMessage: 'Exchange type',
        id: 'TR_TRADING_EXCHANGE_TYPE',
    },
    TR_COPY_TO_CLIPBOARD: {
        defaultMessage: 'Copy',
        id: 'TR_COPY_TO_CLIPBOARD',
    },
    TR_COPIED_TO_CLIPBOARD: {
        defaultMessage: 'Copied',
        id: 'TR_COPIED_TO_CLIPBOARD',
    },
    TR_IMPORT_CSV_MODAL_TITLE: {
        defaultMessage: 'Import addresses from CSV',
        id: 'TR_IMPORT_CSV_MODAL_TITLE',
    },
    TR_IMPORT_CSV_MODAL_SHOW_EXAMPLE: {
        defaultMessage: 'Show CSV example',
        id: 'TR_IMPORT_CSV_MODAL_SHOW_EXAMPLE',
    },
    TR_IMPORT_CSV_MODAL_DELIMITER: {
        defaultMessage: 'Delimiter',
        id: 'TR_IMPORT_CSV_MODAL_DELIMITER',
    },
    TR_IMPORT_CSV_MODAL_DELIMITER_DEFAULT: {
        defaultMessage: 'Auto detect delimiter',
        id: 'TR_IMPORT_CSV_MODAL_DELIMITER_DEFAULT',
    },
    TR_IMPORT_CSV_MODAL_DELIMITER_CUSTOM: {
        defaultMessage: 'Custom delimiter',
        id: 'TR_IMPORT_CSV_MODAL_DELIMITER_CUSTOM',
    },
    TR_IMPORT_CSV_FROM_FILE: {
        defaultMessage: 'Import from file',
        id: 'TR_IMPORT_CSV_FROM_FILE',
    },
    TR_IMPORT_CSV_FROM_TEXT: {
        defaultMessage: 'Import as text',
        id: 'TR_IMPORT_CSV_FROM_TEXT',
    },
    TR_DROPZONE: {
        defaultMessage: 'Drag & drop a file here or click to browse.',
        id: 'TR_DROPZONE',
    },
    TR_DROPZONE_ERROR: {
        defaultMessage: 'Import failed: {error}',
        id: 'TR_DROPZONE_ERROR',
    },
    TR_DROPZONE_ERROR_EMPTY: {
        defaultMessage: 'No file selected',
        id: 'TR_DROPZONE_ERROR_EMPTY',
    },
    TR_DROPZONE_ERROR_FILETYPE: {
        defaultMessage: 'Incorrect file type',
        id: 'TR_DROPZONE_ERROR_FILETYPE',
    },
    TR_ADVANCED_RECOVERY: {
        defaultMessage: 'Advanced recovery',
        description: 'Enter words via obfuscated pin matrix, recovery takes about 5 minutes.',
        id: 'TR_ADVANCED_RECOVERY',
    },
    TR_ADVANCED_RECOVERY_OPTION: {
        defaultMessage: 'Spell out each word of your wallet backup using your Trezor.',
        description: 'Button for selecting advanced recovery option',
        id: 'TR_ADVANCED_RECOVERY_OPTION',
    },
    TR_ALL: {
        defaultMessage: 'All',
        id: 'TR_ALL',
    },
    TR_ONBOARDING_ALLOW_ANALYTICS: {
        defaultMessage: 'Allow anonymous data collection',
        id: 'TR_ONBOARDING_ALLOW_ANALYTICS',
    },
    TR_ALLOW_ANALYTICS: {
        defaultMessage: 'Anonymous data collection',
        id: 'TR_ALLOW_ANALYTICS',
    },
    TR_ALLOW_ANALYTICS_DESCRIPTION: {
        defaultMessage:
            'Help us improve your experience. We never collect sensitive data like balances or transactions. All data is completely anonymous and used solely to enhance the Trezor ecosystem.',
        id: 'TR_ALLOW_ANALYTICS_DESCRIPTION',
    },
    TR_ALLOW_ANALYTICS_PRIVACY_TITLE: {
        defaultMessage: 'Your data is private',
        id: 'TR_ALLOW_ANALYTICS_PRIVACY_TITLE',
    },
    TR_ALLOW_ANALYTICS_PRIVACY_DESCRIPTION: {
        defaultMessage:
            'We respect your privacy by never collecting sensitive personal information such as balances, transactions, or profile details.',
        id: 'TR_ALLOW_ANALYTICS_PRIVACY_DESCRIPTION',
    },
    TR_ALLOW_ANALYTICS_WHAT_WE_COLLECT_DESCRIPTION: {
        defaultMessage:
            'We gather data on app performance, user interactions, and technical issues to continuously improve your experience.',
        id: 'TR_ALLOW_ANALYTICS_WHAT_WE_COLLECT_DESCRIPTION',
    },
    TR_ALLOW_AUTOMATIC_SUITE_UPDATES: {
        defaultMessage: 'Automatic Trezor Suite updates',
        id: 'TR_ALLOW_AUTOMATIC_SUITE_UPDATES',
    },
    TR_ALLOW_AUTOMATIC_SUITE_UPDATES_DESCRIPTION: {
        defaultMessage:
            "Automatically download the latest version of Trezor Suite in the background and install it when restarting the app. This ensures you're always up-to-date with the latest features and security patches. Updates occur without requiring your permission.",
        id: 'TR_ALLOW_AUTOMATIC_SUITE_UPDATES_DESCRIPTION',
    },
    TR_BIO_AUTH: {
        defaultMessage: 'Biometric authentication',
        id: 'TR_BIO_AUTH',
    },
    TR_BIO_AUTH_DESCRIPTION: {
        defaultMessage: 'Use Touch ID or Windows Hello authentication to access Trezor Suite.',
        id: 'TR_BIO_AUTH_DESCRIPTION',
    },
    TR_BIO_AUTH_FAILED: {
        defaultMessage: 'Biometric authentication failed',
        id: 'TR_BIO_AUTH_FAILED',
    },
    TR_BIO_AUTH_SYSTEM_MESSAGE_MAC: {
        defaultMessage: 'verify your identity',
        id: 'TR_BIO_AUTH_SYSTEM_MESSAGE_MAC',
    },
    TR_BIO_AUTH_SYSTEM_MESSAGE_WIN: {
        defaultMessage: 'Use your fingerprint or enter your PIN to access Trezor Suite.',
        id: 'TR_BIO_AUTH_SYSTEM_MESSAGE_WIN',
    },
    TR_ADDRESS_DISPLAY: {
        defaultMessage: 'Spaced address formatting',
        id: 'TR_ADDRESS_DISPLAY',
    },
    TR_ADDRESS_DISPLAY_DESCRIPTION: {
        defaultMessage:
            'Add spaces to addresses for easier reading. When off, addresses are shown as a continuous string.',
        id: 'TR_ADDRESS_DISPLAY_DESCRIPTION',
    },
    TR_HOME_ASSET_TOTAL_BALANCE: {
        defaultMessage: 'Total balance',
        id: 'TR_HOME_ASSET_TOTAL_BALANCE',
    },
    TR_HOME_ASSET_WEEK_PERIOD: {
        defaultMessage: '7d',
        id: 'TR_HOME_ASSET_WEEK_PERIOD',
    },
    TR_HOME_ASSET_EMPTY_TITLE: {
        defaultMessage: "You don't hold any assets",
        id: 'TR_HOME_ASSET_EMPTY_TITLE',
    },
    TR_HOME_ASSET_EMPTY_DESCRIPTION: {
        defaultMessage:
            'Your balance is zero. Receive crypto from another wallet or buy more to add funds.',
        id: 'TR_HOME_ASSET_EMPTY_DESCRIPTION',
    },
    TR_HOME_ASSET_GROUPING_DEFAULT: {
        defaultMessage: 'Default',
        id: 'TR_HOME_ASSET_GROUPING_DEFAULT',
    },
    TR_HOME_ASSET_GROUPING_NETWORKS: {
        defaultMessage: 'By networks',
        id: 'TR_HOME_ASSET_GROUPING_NETWORKS',
    },
    TR_HOME_ASSET_NFT_SUMMARY: {
        defaultMessage:
            '{collections, plural, one {# collection} other {# collections}}{hidden, plural, =0 {} other { · # hidden}}',
        id: 'TR_HOME_ASSET_NFT_SUMMARY',
    },
    TR_HOME_ASSET_NFT_NOT_IN_TOTAL: {
        id: 'TR_HOME_ASSET_NFT_NOT_IN_TOTAL',
        defaultMessage: 'Not included in total',
    },
    TR_HOME_ASSET_NFT_ITEMS: {
        defaultMessage: '{count, plural, one {# item} other {# items}}',
        id: 'TR_HOME_ASSET_NFT_ITEMS',
    },
    TR_HOME_ASSET_NFT_MORE_ITEMS: {
        defaultMessage: '{count, plural, one {+# more item} other {+# more items}}',
        id: 'TR_HOME_ASSET_NFT_MORE_ITEMS',
    },
    TR_HOME_ASSET_NFT_COLLECTION: {
        defaultMessage: 'Collection',
        id: 'TR_HOME_ASSET_NFT_COLLECTION',
    },
    TR_HOME_ASSET_BANNER_TITLE: {
        defaultMessage: 'New! A simpler view of your assets',
        id: 'TR_HOME_ASSET_BANNER_TITLE',
    },
    TR_HOME_ASSET_BANNER_TEXT: {
        defaultMessage:
            'Each asset is totaled across every account that holds it. Click on it to see more details.',
        id: 'TR_HOME_ASSET_BANNER_TEXT',
    },
    TR_HOME_ASSET_FEEDBACK_TITLE: {
        defaultMessage: 'What do you think of the new asset table?',
        id: 'TR_HOME_ASSET_FEEDBACK_TITLE',
    },
    TR_ASSET_DETAIL_MARKET_PRICE: {
        defaultMessage: 'Market price',
        id: 'TR_ASSET_DETAIL_MARKET_PRICE',
    },
    TR_PRICE_CHART_LOAD_ERROR: {
        defaultMessage: "We couldn't load the market data. Try again later.",
        id: 'TR_PRICE_CHART_LOAD_ERROR',
    },
    TR_PRICE_CHART_NO_HISTORY: {
        defaultMessage: 'No price history for this period.',
        id: 'TR_PRICE_CHART_NO_HISTORY',
    },
    TR_ASSET_DETAIL_UNSTAKED: {
        defaultMessage: 'Unstaked',
        id: 'TR_ASSET_DETAIL_UNSTAKED',
    },
    TR_ASSET_DETAIL_MY_BALANCE: {
        defaultMessage: 'My balance',
        id: 'TR_ASSET_DETAIL_MY_BALANCE',
    },
    TR_NO_TRANSACTIONS_YET: {
        defaultMessage: 'No transactions yet.',
        id: 'TR_NO_TRANSACTIONS_YET',
    },
    TR_ASSET_DETAIL_ACCOUNTS: {
        defaultMessage: 'Accounts',
        id: 'TR_ASSET_DETAIL_ACCOUNTS',
    },
    TR_ASSET_DETAIL_SUSPICIOUS_TOKEN_TITLE: {
        defaultMessage: 'Flagged as suspicious',
        id: 'TR_ASSET_DETAIL_SUSPICIOUS_TOKEN_TITLE',
    },
    TR_ASSET_DETAIL_SUSPICIOUS_TOKEN_DESCRIPTION: {
        defaultMessage:
            'You received this token without requesting it. It may be a phishing attempt. Do not interact with its website.',
        id: 'TR_ASSET_DETAIL_SUSPICIOUS_TOKEN_DESCRIPTION',
    },
    TR_ASSET_DETAIL_HIDDEN_TOKEN_TITLE: {
        defaultMessage: 'Hidden by you',
        id: 'TR_ASSET_DETAIL_HIDDEN_TOKEN_TITLE',
    },
    TR_ASSET_DETAIL_HIDDEN_TOKEN_DESCRIPTION: {
        defaultMessage: '{asset} does not appear in your asset list, but it still works normally.',
        id: 'TR_ASSET_DETAIL_HIDDEN_TOKEN_DESCRIPTION',
    },
    TR_ASSET_DETAIL_POLICY_ID: {
        defaultMessage: 'Policy ID',
        id: 'TR_ASSET_DETAIL_POLICY_ID',
    },
    TR_HOME_ASSET_SMALL_BALANCES: {
        defaultMessage: 'Show small balances',
        id: 'TR_HOME_ASSET_SMALL_BALANCES',
    },
    TR_HOME_ASSET_SMALL_BALANCES_SUMMARY: {
        defaultMessage: '{count, plural, one {# asset} other {# assets}}',
        id: 'TR_HOME_ASSET_SMALL_BALANCES_SUMMARY',
    },
    TR_HOME_ASSET_ONLY_SMALL_BALANCES: {
        defaultMessage: 'All your assets have small balances and are currently hidden.',
        id: 'TR_HOME_ASSET_ONLY_SMALL_BALANCES',
    },
    TR_HOME_ASSET_UNHIDE: {
        defaultMessage: 'Unhide',
        id: 'TR_HOME_ASSET_UNHIDE',
    },
    TR_HOME_ASSET_UNHIDE_TITLE: {
        defaultMessage: 'Unhide {asset}?',
        id: 'TR_HOME_ASSET_UNHIDE_TITLE',
    },
    TR_HOME_ASSET_UNHIDE_TEXT: {
        defaultMessage: 'Unhiding will show this token in your asset list again.',
        id: 'TR_HOME_ASSET_UNHIDE_TEXT',
    },
    TR_HOME_ASSET_UNHIDE_UNRECOGNIZED_TEXT: {
        defaultMessage:
            'This token looks suspicious and may be a scam. If you unhide it, it will appear in your asset list again.',
        id: 'TR_HOME_ASSET_UNHIDE_UNRECOGNIZED_TEXT',
    },
    TR_ACCOUNT_ASSETS_BALANCE: {
        defaultMessage: 'Account balance',
        id: 'TR_ACCOUNT_ASSETS_BALANCE',
    },
    TR_ACCOUNT_ASSETS_COUNT: {
        defaultMessage: '{count, plural, one {# asset} other {# assets}}',
        id: 'TR_ACCOUNT_ASSETS_COUNT',
    },
    TR_ASSET: {
        defaultMessage: 'Asset',
        id: 'TR_ASSET',
    },
    TR_ASSETS: {
        defaultMessage: 'Network',
        id: 'TR_ASSETS',
    },
    TR_BACK: {
        defaultMessage: 'Back',
        description: 'Back button',
        id: 'TR_BACK',
    },
    TR_GO_BACK: {
        id: 'TR_GO_BACK',
        defaultMessage: 'Go back',
    },
    TR_CONNECT: {
        defaultMessage: 'Connect',
        id: 'TR_CONNECT',
    },
    TR_CONNECTION_LOST: {
        defaultMessage: 'Connection lost',
        id: 'TR_CONNECTION_LOST',
    },
    TR_UPGRADE_FIRMWARE_TO_DISCOVER_ACCOUNT_ERROR: {
        defaultMessage: 'Upgrade your firmware to access this account. See the blue banner above.',
        id: 'TR_UPGRADE_FIRMWARE_TO_DISCOVER_ACCOUNT_ERROR',
    },
    TR_DISCONNECT: {
        defaultMessage: 'Disconnect',
        id: 'TR_DISCONNECT',
    },
    TR_BACKEND_DISCONNECTED: {
        defaultMessage: 'Unable to connect. Wait a moment and try again.',
        id: 'TR_BACKEND_DISCONNECTED',
    },
    TR_BACKEND_DISCONNECTED_RECONNECTING: {
        defaultMessage:
            'Unable to connect. Wait a moment and try again. Reconnecting in {time} sec...',
        description:
            'Banner shown when a blockchain backend is disconnected and an automatic reconnect countdown is running',
        id: 'TR_BACKEND_DISCONNECTED_RECONNECTING',
    },
    TR_BACKEND_RECONNECTING: {
        defaultMessage: 'Reconnecting in {time} sec...',
        description:
            'Backend row subtitle in debug settings while a reconnect countdown is running',
        id: 'TR_BACKEND_RECONNECTING',
    },
    TR_HOMESCREEN_GALLERY: {
        defaultMessage: 'Gallery',
        id: 'TR_HOMESCREEN_GALLERY',
    },
    TR_BACKUP: {
        defaultMessage: 'Wallet backup',
        id: 'TR_BACKUP',
    },
    TR_BACKUP_FINISHED_BUTTON: {
        defaultMessage: 'Continue to PIN',
        description: 'Exit button after backup is finished',
        id: 'TR_BACKUP_FINISHED_BUTTON',
    },
    TR_BACKUP_FINISHED_TEXT: {
        defaultMessage:
            "Your Trezor is nearly ready. Just make sure your wallet backup is written down and stored safely—without it, your funds can't be recovered.",
        description: 'Text that appears after backup is finished',
        id: 'TR_BACKUP_FINISHED_TEXT',
    },
    TR_BACKUP_FINISHED_TEXT_NFC: {
        defaultMessage:
            'Make sure to store your tags in a secure, private place. No one can recover your assets if you lose your wallet backup, not even Trezor Support.',
        id: 'TR_BACKUP_FINISHED_TEXT_NFC',
    },
    TR_BACKUP_RECOVERY_SEED: {
        defaultMessage: 'Wallet backup',
        id: 'TR_BACKUP_RECOVERY_SEED',
    },
    TR_BACKUP_SUBHEADING_1: {
        defaultMessage:
            "A wallet backup is a series of randomly generated words created by your Trezor. It's important to write down your wallet backup and keep it safe, as it's the only way to recover and access your assets.",
        description: 'Explanation what recovery seed is',
        id: 'TR_BACKUP_SUBHEADING_1',
    },
    TR_ONBOARDING_TREZOR_WILL_DISPLAY_BACKUP: {
        defaultMessage:
            "Your Trezor will display the words of your wallet backup. Write them down accurately and store them securely. It's the only way to recover access to your assets.",
        id: 'TR_ONBOARDING_TREZOR_WILL_DISPLAY_BACKUP',
    },
    TR_ONBOARDING_BACKUP_SUBHEADING: {
        defaultMessage:
            "Your wallet backup consists of a list of words generated by your Trezor. Write them down accurately and store them securely. It's the only way to recover access to your assets.",
        id: 'TR_ONBOARDING_BACKUP_SUBHEADING',
    },
    TR_BASIC_RECOVERY: {
        defaultMessage: 'Standard recovery',
        id: 'TR_BASIC_RECOVERY',
    },
    TR_BATTERY_LEVEL: {
        defaultMessage: 'Battery level: {level}%',
        id: 'TR_BATTERY_LEVEL',
    },
    TR_BASIC_RECOVERY_OPTION: {
        defaultMessage: 'Enter your wallet backup word by word on your computer.',
        description: 'Enter words on your computer, recovery takes about 2 minutes.',
        id: 'TR_BASIC_RECOVERY_OPTION',
    },
    TR_MULTI_SHARE_BACKUP: {
        defaultMessage: 'Multi-share Backup',
        id: 'TR_MULTI_SHARE_BACKUP',
    },
    TR_MULTI_SHARE_BACKUP_DESCRIPTION: {
        defaultMessage:
            'Create multiple 20-word shares (wordlists) to recover your wallet. Set a minimum number of shares required to regain access to your wallet.',
        id: 'TR_MULTI_SHARE_BACKUP_DESCRIPTION',
    },
    TR_MULTI_SHARE_BACKUP_IN_PROGRESS: {
        defaultMessage: 'Multi-share Backup generation in progress',
        id: 'TR_MULTI_SHARE_BACKUP_IN_PROGRESS',
    },
    TR_MULTI_SHARE_BACKUP_IN_PROGRESS_HEADING: {
        defaultMessage: "Welcome back! Let's pick up where you left off.",
        id: 'TR_MULTI_SHARE_BACKUP_IN_PROGRESS_HEADING',
    },
    TR_MULTI_SHARE_BACKUP_IN_PROGRESS_DESCRIPTION: {
        defaultMessage:
            "It's necessary to finish generating your Multi-share Backup shares before continuing. Follow the instructions on your Trezor's screen.",
        id: 'TR_MULTI_SHARE_BACKUP_IN_PROGRESS_DESCRIPTION',
    },
    TR_CREATE_MULTI_SHARE_BACKUP: {
        defaultMessage: 'Create',
        id: 'TR_CREATE_MULTI_SHARE_BACKUP',
    },
    TR_MULTI_SHARE_BACKUP_CALLOUT_1: {
        defaultMessage: 'How does it work?',
        id: 'TR_MULTI_SHARE_BACKUP_CALLOUT_1',
    },
    TR_MULTI_SHARE_BACKUP_CALLOUT_2: {
        defaultMessage: 'What about your current wallet backup?',
        id: 'TR_MULTI_SHARE_BACKUP_CALLOUT_2',
    },
    TR_MULTI_SHARE_BACKUP_EXPLANATION_1: {
        defaultMessage:
            'Create multiple 20-word shares (wordlists) to recover your wallet. Set a minimum number of shares required to regain access to your wallet.',
        id: 'TR_MULTI_SHARE_BACKUP_EXPLANATION_1',
    },
    TR_MULTI_SHARE_BACKUP_EXPLANATION_2: {
        defaultMessage:
            'Your current wallet backup is still valid and can be used to recover your funds. Store it securely, and keep it separate from your Multi-share Backup shares.',
        id: 'TR_MULTI_SHARE_BACKUP_EXPLANATION_2',
    },
    TR_MULTI_SHARE_BACKUP_CHECKBOX_1: {
        defaultMessage: 'This is an advanced feature, and I accept the increased responsibility.',
        id: 'TR_MULTI_SHARE_BACKUP_CHECKBOX_1',
    },
    TR_MULTI_SHARE_BACKUP_CHECKBOX_2: {
        defaultMessage:
            'I understand that my current wallet backup is still valid and able to recover my wallet.',
        id: 'TR_MULTI_SHARE_BACKUP_CHECKBOX_2',
    },
    TR_MULTI_SHARE_TIPS_ON_STORING_BACKUP: {
        defaultMessage: 'Tips for storing your wallet backup',
        id: 'TR_MULTI_SHARE_TIPS_ON_STORING_BACKUP',
    },
    TR_CREATE_MULTI_SHARE_BACKUP_CREATED: {
        defaultMessage: 'Multi-share Backup created',
        id: 'TR_CREATE_MULTI_SHARE_BACKUP_CREATED',
    },
    TR_MULTI_SHARE_BACKUP_GREAT: {
        defaultMessage: 'Well done!',
        id: 'TR_MULTI_SHARE_BACKUP_GREAT',
    },
    TR_CREATE_MULTI_SHARE_BACKUP_CREATED_INFO_TEXT: {
        defaultMessage:
            "You've taken a major step in enhancing your security. Now, select trusted individuals or secure locations to store your shares.",
        id: 'TR_CREATE_MULTI_SHARE_BACKUP_CREATED_INFO_TEXT',
    },
    TR_MULTI_SHARE_BACKUP_SUCCESS_LEFT: {
        defaultMessage: 'Your previous wallet backup',
        id: 'TR_MULTI_SHARE_BACKUP_SUCCESS_LEFT',
    },
    TR_MULTI_SHARE_BACKUP_SUCCESS_LEFT_LINE1: {
        defaultMessage: 'Still recovers your wallet',
        id: 'TR_MULTI_SHARE_BACKUP_SUCCESS_LEFT_LINE1',
    },
    TR_MULTI_SHARE_BACKUP_SUCCESS_LEFT_LINE2: {
        defaultMessage: 'Store securely, separate from your new wallet backup',
        id: 'TR_MULTI_SHARE_BACKUP_SUCCESS_LEFT_LINE2',
    },
    TR_MULTI_SHARE_BACKUP_SUCCESS_RIGHT: {
        defaultMessage: 'Your new Multi-share Backup',
        id: 'TR_MULTI_SHARE_BACKUP_SUCCESS_RIGHT',
    },
    TR_MULTI_SHARE_BACKUP_SUCCESS_RIGHT_LINE1: {
        defaultMessage: 'Recover your wallet with your set minimum number of shares',
        id: 'TR_MULTI_SHARE_BACKUP_SUCCESS_RIGHT_LINE1',
    },
    TR_MULTI_SHARE_BACKUP_SUCCESS_RIGHT_LINE2: {
        defaultMessage: 'Share with trusted individuals or store in secure, separate locations',
        id: 'TR_MULTI_SHARE_BACKUP_SUCCESS_RIGHT_LINE2',
    },
    TR_MULTI_SHARE_BACKUP_SUCCESS_WHY_IS_BACKUP_IMPORTANT: {
        defaultMessage: 'Why is your wallet backup important?',
        id: 'TR_MULTI_SHARE_BACKUP_SUCCESS_WHY_IS_BACKUP_IMPORTANT',
    },
    TR_MULTI_SHARE_BACKUP_LOST_YOUR_TREZOR: {
        defaultMessage: 'Lost your Trezor?',
        id: 'TR_MULTI_SHARE_BACKUP_LOST_YOUR_TREZOR',
    },
    TR_MULTI_SHARE_BACKUP_LOST_YOUR_TREZOR_INFO_TEXT: {
        defaultMessage: 'Use your wallet backup to recover access to your wallet.',
        id: 'TR_MULTI_SHARE_BACKUP_LOST_YOUR_TREZOR_INFO_TEXT',
    },
    TR_MULTI_SHARE_BACKUP_LOST_YOUR_BACKUP: {
        defaultMessage: 'Lost your wallet backup?',
        id: 'TR_MULTI_SHARE_BACKUP_LOST_YOUR_BACKUP',
    },
    TR_MULTI_SHARE_BACKUP_LOST_YOUR_BACKUP_INFO_TEXT: {
        defaultMessage: 'There may be no options to recover your wallet. Contact Trezor Support.',
        id: 'TR_MULTI_SHARE_BACKUP_LOST_YOUR_BACKUP_INFO_TEXT',
    },
    TR_N_MIN: {
        defaultMessage: '{n} min',
        id: 'TR_N_MIN',
    },
    TR_VERIFY_TREZOR_OWNERSHIP: {
        defaultMessage: 'Verify you own this Trezor',
        id: 'TR_VERIFY_TREZOR_OWNERSHIP',
    },
    TR_VERIFY_TREZOR_OWNERSHIP_EXPLANATION: {
        defaultMessage:
            'Confirm you own this wallet by entering your current wallet backup on your Trezor.',
        id: 'TR_VERIFY_TREZOR_OWNERSHIP_EXPLANATION',
    },
    TR_VERIFY_TREZOR_OWNERSHIP_CARD_1: {
        defaultMessage: 'Get your current wallet backup',
        id: 'TR_VERIFY_TREZOR_OWNERSHIP_CARD_1',
    },
    TR_VERIFY_TREZOR_OWNERSHIP_CARD_2: {
        defaultMessage: 'No pictures or digital copies of your wallet backup',
        id: 'TR_VERIFY_TREZOR_OWNERSHIP_CARD_2',
    },
    TR_CREATE_SHARES: {
        defaultMessage: 'Create shares on Trezor',
        id: 'TR_CREATE_SHARES',
    },
    TR_CREATE_SHARES_EXPLANATION: {
        defaultMessage:
            'Select the total number of shares, then choose the minimum number required to recover your Trezor.',
        id: 'TR_CREATE_SHARES_EXPLANATION',
    },
    TR_CREATE_SHARES_EXAMPLE: {
        defaultMessage: 'Example: 5 total shares, any 3 required to recover your wallet.',
        id: 'TR_CREATE_SHARES_EXAMPLE',
    },
    TR_CREATE_SHARES_CARD_1: {
        defaultMessage:
            'Get pen & paper, print <cardsLink>wallet backup cards</cardsLink>, or use <keepLink>Trezor Keep Metal</keepLink>',
        id: 'TR_CREATE_SHARES_CARD_1',
    },
    TR_CREATE_SHARES_CARD_2: {
        defaultMessage: "Don't take pictures or make digital copies of your wallet backup",
        id: 'TR_CREATE_SHARES_CARD_2',
    },
    TR_CREATE_SHARES_CARD_3: {
        defaultMessage: "Make sure it's just you—no curious onlookers",
        id: 'TR_CREATE_SHARES_CARD_3',
    },
    TR_ENTER_EXISTING_BACKUP: {
        defaultMessage: 'Enter current wallet backup on Trezor',
        id: 'TR_ENTER_EXISTING_BACKUP',
    },
    TR_DONT_HAVE_BACKUP: {
        defaultMessage: "I don't have a wallet backup",
        id: 'TR_DONT_HAVE_BACKUP',
    },
    TR_BUY: {
        defaultMessage: 'Buy',
        id: 'TR_BUY',
    },
    TR_CAMERA_NOT_RECOGNIZED: {
        defaultMessage: 'The camera was not recognized.',
        id: 'TR_CAMERA_NOT_RECOGNIZED',
    },
    TR_CAMERA_PERMISSION_DENIED: {
        defaultMessage: 'Permission to access the camera was denied.',
        id: 'TR_CAMERA_PERMISSION_DENIED',
    },
    TR_CHECK_FOR_DEVICES: {
        defaultMessage: 'Find Trezor',
        id: 'TR_CHECK_FOR_DEVICES',
    },
    TR_CHECK_RECOVERY_SEED: {
        defaultMessage: 'Check wallet backup',
        id: 'TR_CHECK_RECOVERY_SEED',
    },
    TR_CHECK_SEED: {
        defaultMessage: 'Check wallet backup',
        id: 'TR_CHECK_SEED',
    },
    TR_CHECKSUM_CONVERSION_INFO: {
        defaultMessage: 'Converted to checksum. <a>Learn more</a>',
        id: 'TR_CHECKSUM_CONVERSION_INFO',
    },
    TR_CLEAR_ALL: {
        defaultMessage: 'Clear all',
        description: 'Clear form button',
        id: 'TR_CLEAR_ALL',
    },
    TR_CLOSE: {
        defaultMessage: 'Close',
        id: 'TR_CLOSE',
    },
    TR_CLOSE_WINDOW: {
        defaultMessage: 'Close window',
        id: 'TR_CLOSE_WINDOW',
    },
    TR_COIN_DISCOVERY_LOADER_DESCRIPTION: {
        defaultMessage: 'Checking passphrase wallet for balances & transactions',
        id: 'TR_COIN_DISCOVERY_LOADER_DESCRIPTION',
    },
    TR_COINS: {
        defaultMessage: 'Networks',
        id: 'TR_COINS',
    },
    TR_SEARCH_NETWORK: {
        defaultMessage: 'Search networks',
        id: 'TR_SEARCH_NETWORK',
    },
    TR_NO_NETWORKS_FOUND: {
        defaultMessage: 'No networks found',
        id: 'TR_NO_NETWORKS_FOUND',
    },
    TR_NO_NETWORKS_FOUND_DESCRIPTION: {
        defaultMessage:
            'Make sure your search terms are spelled correctly or try different keywords.',
        id: 'TR_NO_NETWORKS_FOUND_DESCRIPTION',
    },
    TR_HIDDEN: {
        defaultMessage: 'Hidden',
        id: 'TR_HIDDEN',
    },
    TR_DEFI: {
        defaultMessage: 'DeFi',
        id: 'TR_DEFI',
    },
    TR_DEFI_BANNER_TEXT: {
        id: 'TR_DEFI_BANNER_TEXT',
        defaultMessage:
            'These tokens represent your DeFi positions. Sending or swapping them will transfer ownership of those positions.',
    },
    TR_DEFI_TOKENS_EMPTY: {
        id: 'TR_DEFI_TOKENS_EMPTY',
        defaultMessage: 'No DeFi tokens',
    },
    TR_DEFI_YIELD_TOKEN_BANNER_TITLE: {
        id: 'TR_DEFI_YIELD_TOKEN_BANNER_TITLE',
        defaultMessage: '{token} represents your position in the vault.',
    },
    TR_DEFI_YIELD_TOKEN_BANNER_DESCRIPTION: {
        id: 'TR_DEFI_YIELD_TOKEN_BANNER_DESCRIPTION',
        defaultMessage:
            'If you transfer this token, your entire position will move and rewards will stop.',
    },
    TR_DEFI_NO_VAULT_TOOLTIP: {
        id: 'TR_DEFI_NO_VAULT_TOOLTIP',
        defaultMessage: 'No vault found',
    },
    TR_CONFIRM: {
        defaultMessage: 'Confirm',
        id: 'TR_CONFIRM',
    },
    TR_CONFIRM_ACTION_ON_YOUR: {
        defaultMessage: "Follow the instructions on your Trezor's screen.",
        id: 'TR_CONFIRM_ACTION_ON_YOUR',
    },
    TR_COMPARE_ADDRESS_ON_TREZOR: {
        defaultMessage: 'View the address on your Trezor',
        id: 'TR_COMPARE_ADDRESS_ON_TREZOR',
    },
    TR_CONFIRM_EMPTY_HIDDEN_WALLET_ON: {
        defaultMessage: 'Confirm empty Passphrase wallet on your {deviceLabel}',
        id: 'TR_CONFIRM_EMPTY_HIDDEN_WALLET_ON',
    },
    TR_CONFIRM_PASSPHRASE_WITHOUT_ADVICE_DESCRIPTION: {
        defaultMessage: 'Enter your passphrase to authorize this action.',
        id: 'TR_CONFIRM_PASSPHRASE_WITHOUT_ADVICE_DESCRIPTION',
    },
    TR_CONFIRM_PASSPHRASE: {
        defaultMessage: 'Confirm passphrase',
        id: 'TR_CONFIRM_PASSPHRASE',
    },
    TR_PASSPHRASE: {
        defaultMessage: 'Passphrase',
        id: 'TR_PASSPHRASE',
    },
    TR_PASSPHRASE_NON_ASCII_CHARS: {
        defaultMessage:
            'Use only <code>ABC</code>, <code>abc</code>, <code>123</code>, <code>spaces</code>, and <code>these special characters</code>.',
        id: 'TR_PASSPHRASE_NON_ASCII_CHARS',
    },
    TR_PASSPHRASE_NON_ASCII_CHARS_WARNING: {
        defaultMessage:
            'The use of unsupported special characters may cause compatibility issues in the future.',
        id: 'TR_PASSPHRASE_NON_ASCII_CHARS_WARNING',
    },
    TR_CONFIRMED_TX: {
        defaultMessage: 'Confirmed',
        id: 'TR_CONFIRMED_TX',
    },
    TR_CONNECT_UNLOCK_YOUR_DEVICE: {
        defaultMessage: 'Connect & unlock your Trezor',
        description: 'Prompt to user to connect and unlock device in modal.',
        id: 'TR_CONNECT_UNLOCK_YOUR_DEVICE',
    },
    TR_CONNECT_UNLOCK_BLUETOOTH_DEVICE: {
        defaultMessage: 'Turn on & unlock your Trezor Safe 7',
        id: 'TR_CONNECT_UNLOCK_BLUETOOTH_DEVICE',
    },
    TR_CONNECT_DEVICE_NAME: {
        defaultMessage: 'Connect <b>{deviceName}</b>',
        id: 'TR_CONNECT_DEVICE_NAME',
    },
    TR_VIA_CABLE: {
        defaultMessage: 'via cable',
        id: 'TR_VIA_CABLE',
    },
    TR_VIA_BLUETOOTH: {
        defaultMessage: 'via Bluetooth',
        id: 'TR_VIA_BLUETOOTH',
    },
    TR_CONNECT_YOUR_DEVICE: {
        defaultMessage: 'Connect & unlock your Trezor',
        description: 'Prompt to user to connect his device.',
        id: 'TR_CONNECT_YOUR_DEVICE',
    },
    TR_CONNECT_DEVICE_DESCRIPTION: {
        defaultMessage: 'Connect your Trezor to manage your assets.',
        description: 'Description under the connection prompt',
        id: 'TR_CONNECT_DEVICE_DESCRIPTION',
    },
    TR_RECONNECT_YOUR_DEVICE: {
        defaultMessage: 'Reconnect your Trezor',
        description: 'Prompt to user to reconnect his device.',
        id: 'TR_RECONNECT_YOUR_DEVICE',
    },
    TR_CONNECT_DEVICE: {
        defaultMessage: 'Connect Trezor',
        id: 'TR_CONNECT_DEVICE',
    },
    TR_CONNECTED: {
        defaultMessage: 'Connected',
        description: 'Device status',
        id: 'TR_CONNECTED',
    },
    TR_DEVICE_STATUS_LOCKED: {
        defaultMessage: 'Locked',
        description: 'Device status of a connected device that waits to be unlocked',
        id: 'TR_DEVICE_STATUS_LOCKED',
    },
    TR_CONTACT_SUPPORT: {
        defaultMessage: 'Contact Trezor Support',
        description: 'Button to click to contact support',
        id: 'TR_CONTACT_SUPPORT',
    },
    TR_CONTINUE: {
        defaultMessage: 'Continue',
        description: 'Generic continue button',
        id: 'TR_CONTINUE',
    },
    TR_YES_CONTINUE: {
        defaultMessage: 'Yes, I have',
        id: 'TR_YES_CONTINUE',
    },
    TR_SETUP_MY_TREZOR: {
        defaultMessage: 'Set up my Trezor',
        id: 'TR_SETUP_MY_TREZOR',
    },
    TR_UNHIDE_TOKEN_TITLE: {
        defaultMessage: 'Show this token?',
        id: 'TR_UNHIDE_TOKEN_TITLE',
    },
    TR_UNHIDE_TOKEN_TEXT: {
        defaultMessage: 'This token appears to be suspicious and may be a scam.',
        id: 'TR_UNHIDE_TOKEN_TEXT',
    },
    TR_NOT_YOUR_RECEIVE_ADDRRESS: {
        defaultMessage: "This isn't your receive address.",
        id: 'TR_NOT_YOUR_RECEIVE_ADDRRESS',
    },
    TR_COPY_ADDRESS_CONTRACT: {
        defaultMessage: 'Never send funds to a contract address.',
        id: 'TR_COPY_ADDRESS_CONTRACT',
    },
    TR_COPY_ADDRESS_FINGERPRINT: {
        defaultMessage: 'Never send funds to a fingerprint address.',
        id: 'TR_COPY_ADDRESS_FINGERPRINT',
    },
    TR_COPY_ADDRESS_POLICY_ID: {
        defaultMessage: 'Never send funds to a policy ID address.',
        id: 'TR_COPY_ADDRESS_POLICY_ID',
    },
    TR_CREATE_BACKUP: {
        defaultMessage: 'Create wallet backup',
        id: 'TR_CREATE_BACKUP',
    },
    TR_CREATE_ADDITIONAL_BACKUP: {
        defaultMessage: 'Create additional backup',
        id: 'TR_CREATE_ADDITIONAL_BACKUP',
    },
    TR_CREATE_ADDITIONAL_BACKUP_HOW: {
        defaultMessage: 'How does it work?',
        id: 'TR_CREATE_ADDITIONAL_BACKUP_HOW',
    },
    TR_CREATE_ADDITIONAL_BACKUP_HOW_DESCRIPTION: {
        defaultMessage:
            'Your Trezor creates a new wallet backup in addition to the one you already have.',
        id: 'TR_CREATE_ADDITIONAL_BACKUP_HOW_DESCRIPTION',
    },
    TR_CREATE_ADDITIONAL_BACKUP_CURRENT: {
        defaultMessage: 'What about your current backup?',
        id: 'TR_CREATE_ADDITIONAL_BACKUP_CURRENT',
    },
    TR_CREATE_ADDITIONAL_BACKUP_CURRENT_DESCRIPTION: {
        defaultMessage:
            'Your current wallet backup is still valid and can be used to recover your funds. Store it securely if you want to keep it. Otherwise destroy it.',
        id: 'TR_CREATE_ADDITIONAL_BACKUP_CURRENT_DESCRIPTION',
    },
    TR_CREATE_ADDITIONAL_BACKUP_UNDERSTAND: {
        defaultMessage:
            'I understand that my current wallet backup is still valid and able to recover my wallet.',
        id: 'TR_CREATE_ADDITIONAL_BACKUP_UNDERSTAND',
    },
    TR_CREATE_ADDITIONAL_BACKUP_CREATE_STEP: {
        defaultMessage: 'Create your new backup',
        id: 'TR_CREATE_ADDITIONAL_BACKUP_CREATE_STEP',
    },
    TR_CREATE_ADDITIONAL_BACKUP_CREATE_STEP_DESCRIPTION: {
        defaultMessage: 'Select your new wallet backup type and create the backup.',
        id: 'TR_CREATE_ADDITIONAL_BACKUP_CREATE_STEP_DESCRIPTION',
    },
    TR_CREATE_NEW_WALLET_BACKUP: {
        defaultMessage: 'Create wallet backup',
        id: 'TR_CREATE_NEW_WALLET_BACKUP',
    },
    TR_CREATE_NEW_WALLET_BACKUP_DESCRIPTION: {
        defaultMessage: 'Create a new wallet backup in addition to the one you already have.',
        id: 'TR_CREATE_NEW_WALLET_BACKUP_DESCRIPTION',
    },
    TR_DETAIL: {
        defaultMessage: 'Detail',
        description: 'Button in modal, button in UTXO selection',
        id: 'TR_DETAIL',
    },
    TR_DEVICE: {
        defaultMessage: 'Device',
        description: 'Category in Settings, step in Onboarding',
        id: 'TR_DEVICE',
    },
    TR_DEVICE_LABEL_IS_NOT_BACKED_UP: {
        defaultMessage: "Device {deviceLabel} isn't backed up",
        id: 'TR_DEVICE_LABEL_IS_NOT_BACKED_UP',
    },
    TR_DEVICE_NOT_CONNECTED: {
        defaultMessage: 'Device not connected',
        id: 'TR_DEVICE_NOT_CONNECTED',
    },
    TR_DEVICE_WALLET_MISMATCH: {
        defaultMessage:
            'This account belongs to a different wallet. Select the correct one to continue.',
        id: 'TR_DEVICE_WALLET_MISMATCH',
    },
    TR_DEVICE_FW_UNKNOWN: {
        defaultMessage: 'Unknown',
        id: 'TR_DEVICE_FW_UNKNOWN',
    },
    TR_DEVICE_LABEL_IS_NOT_CONNECTED: {
        defaultMessage: "Device {deviceLabel} isn't connected",
        id: 'TR_DEVICE_LABEL_IS_NOT_CONNECTED',
    },
    TR_DEVICE_LABEL_IS_UNAVAILABLE: {
        defaultMessage: 'Device {deviceLabel} is unavailable',
        id: 'TR_DEVICE_LABEL_IS_UNAVAILABLE',
    },
    TR_NONCE_ERROR: {
        defaultMessage: "Nonce couldn't be generated. Try again.",
        id: 'TR_NONCE_ERROR',
    },
    TR_VERIFY_ERROR: {
        defaultMessage: "Address couldn't be verified. Try again.",
        id: 'TR_VERIFY_ERROR',
    },
    TR_PAYMENT_REQUESTS_ERROR: {
        defaultMessage: "Payment request couldn't be created. Try again.",
        id: 'TR_PAYMENT_REQUESTS_ERROR',
    },
    TR_ETH_ADDRESS_NOT_USED_NOT_CHECKSUMMED: {
        defaultMessage:
            "Address has no transaction history and isn't checksummed. Check that the address is correct.",
        id: 'TR_ETH_ADDRESS_NOT_USED_NOT_CHECKSUMMED',
    },
    TR_ADDRESS_CANT_VERIFY_HISTORY: {
        defaultMessage: 'Unable to verify address history. Check that the address is correct.',
        id: 'TR_ADDRESS_CANT_VERIFY_HISTORY',
    },
    TR_ENS_RESOLVING: {
        defaultMessage: 'Resolving name…',
        id: 'TR_ENS_RESOLVING',
    },
    TR_ENS_WALLET_ADDRESS: {
        defaultMessage: 'Wallet address: {address}',
        id: 'TR_ENS_WALLET_ADDRESS',
    },
    TR_ENS_PRIMARY_NAME: {
        defaultMessage: 'Wallet: {name}',
        id: 'TR_ENS_PRIMARY_NAME',
    },
    TR_ENS_RESOLVE_FAILED: {
        defaultMessage: 'Could not resolve name. Check it is correct.',
        id: 'TR_ENS_RESOLVE_FAILED',
    },
    TR_SEND_ADDRESS_CONFIRMATION_ENS_NOTE: {
        defaultMessage: 'Sending to {ensName}',
        id: 'TR_SEND_ADDRESS_CONFIRMATION_ENS_NOTE',
    },
    TR_SEND_ADDRESS_CONFIRMATION_ENS_WALLET_ADDRESS: {
        defaultMessage: 'Wallet address: {address}',
        id: 'TR_SEND_ADDRESS_CONFIRMATION_ENS_WALLET_ADDRESS',
    },
    TR_EVM_ADDRESS_IS_CONTRACT: {
        defaultMessage: "You're sending funds to a contract address.",
        id: 'TR_EVM_ADDRESS_IS_CONTRACT',
    },
    TR_ADDRESS_POSSIBLE_POISONING: {
        defaultMessage:
            'This address appears in suspected scam transactions or closely resembles an address in your history. Check every character before sending. <a>Learn more</a>',
        id: 'TR_ADDRESS_POSSIBLE_POISONING',
    },
    TR_ADDRESS_NEW_RECIPIENT: {
        defaultMessage: "You haven't sent to this address before. Double-check it before sending.",
        id: 'TR_ADDRESS_NEW_RECIPIENT',
    },
    TR_ADDRESS_LAST_SENT: {
        defaultMessage: 'Last sent {relativeTime}',
        id: 'TR_ADDRESS_LAST_SENT',
    },
    TR_I_UNDERSTAND_THE_RISK: {
        defaultMessage: 'I understand',
        id: 'TR_I_UNDERSTAND_THE_RISK',
    },
    TR_NEEDS_ATTENTION_NEW_DEVICE: {
        defaultMessage: 'A new Trezor is connected.',
        id: 'TR_NEEDS_ATTENTION_NEW_DEVICE',
    },
    TR_NEEDS_ATTENTION_SEEDLESS: {
        defaultMessage: "Your Trezor doesn't have a wallet backup.",
        id: 'TR_NEEDS_ATTENTION_SEEDLESS',
    },
    TR_NEEDS_ATTENTION_USED_IN_OTHER_WINDOW: {
        defaultMessage: 'Your Trezor is already in use.',
        id: 'TR_NEEDS_ATTENTION_USED_IN_OTHER_WINDOW',
    },
    TR_NEEDS_ATTENTION_WAS_USED_IN_OTHER_WINDOW: {
        defaultMessage: 'Your Trezor is already in use.',
        id: 'TR_NEEDS_ATTENTION_WAS_USED_IN_OTHER_WINDOW',
    },
    TR_NEEDS_ATTENTION_UNACQUIRED: {
        defaultMessage: 'Your Trezor is already in use in another window.',
        id: 'TR_NEEDS_ATTENTION_UNACQUIRED',
    },
    TR_USE_HERE: {
        defaultMessage: 'Use here',
        id: 'TR_USE_HERE',
    },
    TR_NEEDS_ATTENTION_FIRMWARE_REQUIRED: {
        defaultMessage: 'A firmware update is required.',
        id: 'TR_NEEDS_ATTENTION_FIRMWARE_REQUIRED',
    },
    TR_NEEDS_ATTENTION_FIRMWARE_CORRUPTED: {
        defaultMessage: "Your Trezor's firmware is corrupt. Reinstall it to continue.",
        id: 'TR_NEEDS_ATTENTION_FIRMWARE_CORRUPTED',
    },
    TR_NEEDS_ATTENTION_UNAVAILABLE: {
        defaultMessage: 'Your Trezor is unavailable.',
        id: 'TR_NEEDS_ATTENTION_UNAVAILABLE',
    },
    TR_NEEDS_ATTENTION_UNREADABLE: {
        defaultMessage: "Your Trezor isn't readable.",
        id: 'TR_NEEDS_ATTENTION_UNREADABLE',
    },
    TR_NEEDS_ATTENTION_UNACQUIRED_THP_REQUIRED: {
        defaultMessage: 'Create a secure connection',
        id: 'TR_NEEDS_ATTENTION_UNACQUIRED_THP_REQUIRED',
    },
    TR_NEEDS_ATTENTION_UNABLE_TO_CONNECT: {
        defaultMessage: "We can't connect to your Trezor",
        id: 'TR_NEEDS_ATTENTION_UNABLE_TO_CONNECT',
    },
    TR_NEEDS_ATTENTION_CONNECT_USB_OR_BLUETOOTH: {
        id: 'TR_NEEDS_ATTENTION_CONNECT_USB_OR_BLUETOOTH',
        defaultMessage: 'Make sure your Trezor is connected via USB or Bluetooth and unlocked.',
    },
    TR_NEEDS_ATTENTION_DEVICE_BUSY: {
        defaultMessage: 'Your Trezor is in an incorrect state. Restart it to connect.',
        id: 'TR_NEEDS_ATTENTION_DEVICE_BUSY',
    },
    TR_NEEDS_ATTENTION_DEVICE_LOCKED: {
        defaultMessage: 'Your Trezor is locked. Unlock it to continue.',
        id: 'TR_NEEDS_ATTENTION_DEVICE_LOCKED',
    },
    TR_DEVICE_CONNECTED_BUSY_BOOTLOADER: {
        defaultMessage: 'Trezor is already in use',
        id: 'TR_DEVICE_CONNECTED_BUSY_BOOTLOADER',
    },
    TR_DEVICE_CONNECTED_BUSY_BOOTLOADER_DESCRIPTION: {
        defaultMessage: 'Device may be in the bootloader mode, restart the device and try again.',
        id: 'TR_DEVICE_CONNECTED_BUSY_BOOTLOADER_DESCRIPTION',
    },
    TR_NEEDS_TREZOR_HOST_PROTOCOL_PAIRING: {
        defaultMessage: 'Trezor Safe 7 detected',
        id: 'TR_NEEDS_TREZOR_HOST_PROTOCOL_PAIRING',
    },
    TR_FIRMWARE_CORRUPTED_CONNECT_TITLE: {
        defaultMessage: "Your Trezor's firmware is corrupt",
        id: 'TR_FIRMWARE_CORRUPTED_CONNECT_TITLE',
    },
    TR_FIRMWARE_CORRUPTED_CONNECT_DESCRIPTION: {
        defaultMessage: 'Firmware installation may have failed.',
        id: 'TR_FIRMWARE_CORRUPTED_CONNECT_DESCRIPTION',
    },
    TR_UDEV_DOWNLOAD_TITLE: {
        defaultMessage: 'Download udev rules',
        id: 'TR_UDEV_DOWNLOAD_TITLE',
    },
    TR_UDEV_DOWNLOAD_DESC: {
        defaultMessage:
            'In some cases, Linux users need to install udev rules to access their Trezor. Install the following package and reconnect your Trezor.',
        id: 'TR_UDEV_DOWNLOAD_DESC',
    },
    TR_UDEV_DOWNLOAD_MANUAL: {
        defaultMessage: 'Manual configuration (advanced)',
        id: 'TR_UDEV_DOWNLOAD_MANUAL',
    },
    TR_DEVICE_SECURITY: {
        defaultMessage: 'Security',
        id: 'TR_DEVICE_SECURITY',
    },
    TR_DEVICE_SETTINGS_FACTORY_RESET: {
        defaultMessage: 'Factory reset',
        id: 'TR_DEVICE_SETTINGS_FACTORY_RESET',
    },
    TR_DEVICE_SETTINGS_WIPE_DEVICE: {
        defaultMessage: 'Wipe device',
        id: 'TR_DEVICE_SETTINGS_WIPE_DEVICE',
    },
    TR_DEVICE_SETTINGS_CUSTOM_FIRMWARE_BUTTON: {
        defaultMessage: 'Install',
        id: 'TR_DEVICE_SETTINGS_CUSTOM_FIRMWARE_BUTTON',
    },
    TR_DEVICE_SETTINGS_CUSTOM_FIRMWARE_TITLE: {
        defaultMessage: 'Install custom firmware',
        id: 'TR_DEVICE_SETTINGS_CUSTOM_FIRMWARE_TITLE',
    },
    TR_DEVICE_SETTINGS_CUSTOM_FIRMWARE_DESCRIPTION: {
        defaultMessage:
            "Install custom firmware at your own risk—this will erase your device's memory and could render it unusable. Proceed only if you're absolutely sure.",
        id: 'TR_DEVICE_SETTINGS_CUSTOM_FIRMWARE_DESCRIPTION',
    },
    TR_DEVICE_SETTINGS_DEVICE_EDIT_LABEL: {
        defaultMessage: 'Save name',
        id: 'TR_DEVICE_SETTINGS_DEVICE_EDIT_LABEL',
    },
    TR_DEVICE_SETTINGS_DEVICE_LABEL: {
        defaultMessage: 'Device name',
        id: 'TR_DEVICE_SETTINGS_DEVICE_LABEL',
    },
    TR_DEVICE_SETTINGS_DISPLAY_ROTATION: {
        defaultMessage: 'Display rotation',
        id: 'TR_DEVICE_SETTINGS_DISPLAY_ROTATION',
    },
    TR_DEVICE_SETTINGS_HOMESCREEN_IMAGE_SETTINGS: {
        defaultMessage:
            "Change your Trezor's wallpaper. Recommended dimensions: {width}×{height} px.",
        id: 'TR_DEVICE_SETTINGS_HOMESCREEN_IMAGE_SETTINGS',
    },
    TR_DEVICE_SETTINGS_HOMESCREEN_IMAGE_SETTINGS_BW: {
        defaultMessage: 'Image must be purely black and white—no grayscale.',
        id: 'TR_DEVICE_SETTINGS_HOMESCREEN_IMAGE_SETTINGS_BW',
    },
    TR_DEVICE_SETTINGS_HOMESCREEN_EDITOR: {
        defaultMessage: 'Wallpaper editor',
        id: 'TR_DEVICE_SETTINGS_HOMESCREEN_EDITOR',
    },
    TR_DEVICE_SETTINGS_HOMESCREEN_SELECT_FROM_GALLERY: {
        defaultMessage: 'Gallery',
        id: 'TR_DEVICE_SETTINGS_HOMESCREEN_SELECT_FROM_GALLERY',
    },
    TR_DEVICE_SETTINGS_HOMESCREEN_TITLE: {
        defaultMessage: 'Device wallpaper',
        id: 'TR_DEVICE_SETTINGS_HOMESCREEN_TITLE',
    },
    TR_DEVICE_SETTINGS_HOMESCREEN_UPLOAD_IMAGE: {
        defaultMessage: 'Upload',
        id: 'TR_DEVICE_SETTINGS_HOMESCREEN_UPLOAD_IMAGE',
    },
    TR_DEVICE_SETTINGS_PASSPHRASE_DESC: {
        defaultMessage:
            'Add a passphrase to create a separate, extra-secure wallet. Each Passphrase wallet is unique and only accessible with its own passphrase.',
        id: 'TR_DEVICE_SETTINGS_PASSPHRASE_DESC',
    },
    TR_DEVICE_SETTINGS_SAFETY_CHECKS_TITLE: {
        defaultMessage: 'Safety checks',
        id: 'TR_DEVICE_SETTINGS_SAFETY_CHECKS_TITLE',
    },
    TR_DEVICE_SETTINGS_SAFETY_CHECKS_DESC: {
        defaultMessage:
            'Use safety checks to prevent non-standard transactions. You can temporarily disable them if needed.',
        id: 'TR_DEVICE_SETTINGS_SAFETY_CHECKS_DESC',
    },
    TR_DEVICE_SETTINGS_SAFETY_CHECKS_BUTTON: {
        defaultMessage: 'Change',
        id: 'TR_DEVICE_SETTINGS_SAFETY_CHECKS_BUTTON',
    },
    TR_SAFETY_CHECKS_MODAL_TITLE: {
        defaultMessage: 'Safety checks',
        id: 'TR_SAFETY_CHECKS_MODAL_TITLE',
    },
    TR_SAFETY_CHECKS_STRICT_LEVEL: {
        defaultMessage: 'Strict',
        id: 'TR_SAFETY_CHECKS_STRICT_LEVEL',
    },
    TR_SAFETY_CHECKS_STRICT_LEVEL_DESC: {
        defaultMessage: 'Comply with complete Trezor protection & security.',
        id: 'TR_SAFETY_CHECKS_STRICT_LEVEL_DESC',
    },
    TR_SAFETY_CHECKS_PROMPT_LEVEL: {
        defaultMessage: 'Prompt',
        id: 'TR_SAFETY_CHECKS_PROMPT_LEVEL',
    },
    TR_SAFETY_CHECKS_PROMPT_LEVEL_WARNING: {
        defaultMessage: 'Change at your own risk!',
        id: 'TR_SAFETY_CHECKS_PROMPT_LEVEL_WARNING',
    },
    TR_SAFETY_CHECKS_PROMPT_LEVEL_DESC: {
        defaultMessage:
            'Enable potentially unsafe actions, including mismatched keys or high fees, by manually approving them on your Trezor.',
        id: 'TR_SAFETY_CHECKS_PROMPT_LEVEL_DESC',
    },
    TR_SAFETY_CHECKS_DISABLED_WARNING: {
        defaultMessage: 'Safety checks are disabled.',
        id: 'TR_SAFETY_CHECKS_DISABLED_WARNING',
    },
    TR_SAFETY_CHECKS_BANNER_CHANGE: {
        defaultMessage: 'Settings',
        id: 'TR_SAFETY_CHECKS_BANNER_CHANGE',
    },
    TR_DEVICE_SETTINGS_PASSPHRASE_TITLE: {
        defaultMessage: 'Use Passphrase wallets',
        id: 'TR_DEVICE_SETTINGS_PASSPHRASE_TITLE',
    },
    TR_DEVICE_SETTINGS_PIN_PROTECTION_DESC: {
        defaultMessage:
            'Use a strong PIN to help protect your device from unauthorized access and keep your assets safe.',
        id: 'TR_DEVICE_SETTINGS_PIN_PROTECTION_DESC',
    },
    TR_DEVICE_SETTINGS_PIN_PROTECTION_TITLE: {
        defaultMessage: 'PIN',
        id: 'TR_DEVICE_SETTINGS_PIN_PROTECTION_TITLE',
    },
    TR_DEVICE_SETTINGS_CHANGE_PIN_DESC: {
        defaultMessage:
            'Update your PIN if it has been compromised or if you wish to change it for any reason.',
        id: 'TR_DEVICE_SETTINGS_CHANGE_PIN_DESC',
    },
    TR_DEVICE_SETTINGS_CHANGE_PIN_TITLE: {
        defaultMessage: 'Change PIN',
        id: 'TR_DEVICE_SETTINGS_CHANGE_PIN_TITLE',
    },
    TR_DEVICE_SETTINGS_HAPTIC_FEEDBACK_DESC: {
        defaultMessage: 'Add vibration feedback for smoother, more intuitive interactions.',
        id: 'TR_DEVICE_SETTINGS_HAPTIC_FEEDBACK_DESC',
    },
    TR_DEVICE_SETTINGS_HAPTIC_FEEDBACK_TITLE: {
        defaultMessage: 'Haptic feedback',
        id: 'TR_DEVICE_SETTINGS_HAPTIC_FEEDBACK_TITLE',
    },
    TR_DEVICE_SETTINGS_BRIGHTNESS_DESC: {
        defaultMessage: "Adjust your Trezor's screen brightness.",
        id: 'TR_DEVICE_SETTINGS_BRIGHTNESS_DESC',
    },
    TR_DEVICE_SETTINGS_BRIGHTNESS_TITLE: {
        defaultMessage: 'Screen brightness',
        id: 'TR_DEVICE_SETTINGS_BRIGHTNESS_TITLE',
    },
    TR_DEVICE_SETTINGS_BRIGHTNESS_BUTTON: {
        defaultMessage: 'Change',
        id: 'TR_DEVICE_SETTINGS_BRIGHTNESS_BUTTON',
    },
    TR_DEVICE_SETTINGS_WIPE_CODE_TITLE: {
        defaultMessage: 'Set up wipe code',
        id: 'TR_DEVICE_SETTINGS_WIPE_CODE_TITLE',
    },
    TR_DEVICE_SETTINGS_WIPE_CODE_DESC: {
        defaultMessage:
            'Set up a wipe code to create a "self-destruct" code that securely erases your Trezor\'s data when entered.',
        id: 'TR_DEVICE_SETTINGS_WIPE_CODE_DESC',
    },
    TR_DEVICE_SETTINGS_AUTO_LOCK: {
        defaultMessage: 'Auto-lock',
        id: 'TR_DEVICE_SETTINGS_AUTO_LOCK',
    },
    TR_DEVICE_SETTINGS_AUTO_LOCK_SUBHEADING: {
        defaultMessage: 'Set the time when your device locks automatically.',
        id: 'TR_DEVICE_SETTINGS_AUTO_LOCK_SUBHEADING',
    },
    TR_DEVICE_SETTINGS_AFTER_DELAY: {
        defaultMessage: 'Auto-lock after',
        id: 'TR_DEVICE_SETTINGS_AFTER_DELAY',
    },
    TR_SECURITY_CHECK_HOLOGRAM: {
        defaultMessage:
            "Note that device packaging, including holograms and security seals, have been updated over time. You can verify packaging details <packaging>here</packaging>. \n\nEnsure your device was purchased from either the official Trezor Shop or from one of <reseller>our trusted sellers</reseller>. Otherwise, there's a risk that your device might be a counterfeit. \n\nIf you suspect that your device isn't genuine, <support>contact Trezor Support</support>.",
        id: 'TR_SECURITY_CHECK_HOLOGRAM',
    },
    TR_DISCONNECT_YOUR_DEVICE: {
        defaultMessage: 'Disconnect your Trezor',
        description: 'Prompt to disconnect device.',
        id: 'TR_DISCONNECT_YOUR_DEVICE',
    },
    TR_DISCONNECTED: {
        defaultMessage: 'Disconnected',
        description: 'Device status',
        id: 'TR_DISCONNECTED',
    },
    TR_DOWNLOAD: {
        defaultMessage: 'Download',
        description: 'Download button',
        id: 'TR_DOWNLOAD',
    },
    TR_EAST: {
        defaultMessage: 'East',
        id: 'TR_EAST',
    },
    TR_ENABLE_NETWORK_BUTTON: {
        defaultMessage: 'Find my {networkName} accounts',
        id: 'TR_ENABLE_NETWORK_BUTTON',
    },
    TR_ENTER_PASSPHRASE: {
        defaultMessage: 'Enter passphrase',
        id: 'TR_ENTER_PASSPHRASE',
    },
    TR_ENTER_PASSPHRASE_ON_DEVICE: {
        defaultMessage: 'Enter passphrase on Trezor',
        id: 'TR_ENTER_PASSPHRASE_ON_DEVICE',
    },
    TR_ENTER_PASSPHRASE_ON_DEVICE_LABEL: {
        defaultMessage: 'Enter passphrase on {deviceLabel}',
        id: 'TR_ENTER_PASSPHRASE_ON_DEVICE_LABEL',
    },
    TR_ENTER_PIN: {
        defaultMessage: 'Enter PIN',
        description: 'Text for Header and Button when submitting PIN',
        id: 'TR_ENTER_PIN',
    },
    TR_ENTER_NEW_PIN: {
        defaultMessage: 'Enter new PIN',
        description: 'Text for Header and Button when entering new PIN',
        id: 'TR_ENTER_NEW_PIN',
    },
    TR_RE_ENTER_NEW_PIN: {
        defaultMessage: 'Re-enter new PIN',
        description: 'Text for Header and Button when re-entering PIN',
        id: 'TR_RE_ENTER_NEW_PIN',
    },
    TR_ENTER_WIPECODE: {
        defaultMessage: 'Enter wipe code',
        description: 'Text for Header and Button when submitting wipe code',
        id: 'TR_ENTER_WIPECODE',
    },
    TR_RE_ENTER_WIPECODE: {
        defaultMessage: 'Re-enter wipe code',
        description: 'Text for Header and Button when re-entering wipe code',
        id: 'TR_RE_ENTER_WIPECODE',
    },
    TR_ENTER_SEED_WORDS_INSTRUCTION: {
        defaultMessage:
            'Enter the words from your wallet backup here in the order displayed on your Trezor.',
        description:
            'User is instructed to enter words from seed (backup) into the form in browser',
        id: 'TR_ENTER_SEED_WORDS_INSTRUCTION',
    },
    TR_ENTERED_PIN_NOT_CORRECT: {
        defaultMessage: 'Incorrect PIN for {deviceLabel}',
        id: 'TR_ENTERED_PIN_NOT_CORRECT',
    },
    TR_EXCHANGE_RATE: {
        defaultMessage: 'Price',
        id: 'TR_EXCHANGE_RATE',
    },
    TR_7D_CHANGE: {
        id: 'TR_7D_CHANGE',
        defaultMessage: '7D change',
    },
    TR_FAILED_BACKUP: {
        defaultMessage: 'Wallet backup failed. Wipe your Trezor and start the setup again.',
        id: 'TR_FAILED_BACKUP',
    },
    TR_RECEIVE_ADDRESS_FAILED_BACKUP: {
        defaultMessage: "Wallet backup failed. Sending funds to this wallet isn't safe or secure.",
        id: 'TR_RECEIVE_ADDRESS_FAILED_BACKUP',
    },
    TR_FIAT_RATES_NOT_AVAILABLE: {
        defaultMessage: 'Rate not available',
        id: 'TR_FIAT_RATES_NOT_AVAILABLE',
    },
    TR_EXCHANGE_RATE_NOT_AVAILABLE_TOOLTIP: {
        defaultMessage: 'The exchange rate is currently not available.',
        id: 'TR_EXCHANGE_RATE_NOT_AVAILABLE_TOOLTIP',
    },
    TR_FIRMWARE: {
        defaultMessage: 'Firmware',
        id: 'TR_FIRMWARE',
    },
    TR_FIRMWARE_INSTALLED_TEXT: {
        defaultMessage: 'This device has firmware {type}{version} installed.',
        description:
            'Text to display in case device has firmware installed but it is outdated. In case type is defined, space is added in code.',
        id: 'TR_FIRMWARE_INSTALLED_TEXT',
    },
    TR_INSTALL_FIRMWARE: {
        defaultMessage: 'Install firmware',
        description: 'Heading in onboarding when user is about to install a new firmware',
        id: 'TR_INSTALL_FIRMWARE',
    },
    TR_SWITCH_FIRMWARE_TO: {
        defaultMessage: 'Switch firmware to {firmwareType}',
        id: 'TR_SWITCH_FIRMWARE_TO',
    },
    TR_INSTALL_BITCOIN_ONLY_FW: {
        defaultMessage: 'Install {bitcoinOnly} firmware',
        description: 'Heading in onboarding when user is about to install Bitcoin-only firmware',
        id: 'TR_INSTALL_BITCOIN_ONLY_FW',
    },
    TR_INSTALL_FW_DISABLED_MULTIPLE_DEVICES: {
        defaultMessage: "Installing firmware with multiple devices connected isn't allowed.",
        id: 'TR_INSTALL_FW_DISABLED_MULTIPLE_DEVICES',
    },
    TR_FIRMWARE_SUBHEADING_NONE: {
        defaultMessage:
            'Your Trezor ships without firmware for security reasons. To start using it safely, install the latest firmware. Bitcoin-only user? We recommend the <button>{bitcoinOnly} firmware</button>.',
        description: 'Main text on firmware page for devices without firmware',
        id: 'TR_FIRMWARE_SUBHEADING_NONE',
    },
    TR_FIRMWARE_SUBHEADING_UNKNOWN: {
        defaultMessage:
            'Your Trezor ships without firmware for security reasons. To start using it safely, install the latest firmware. Bitcoin-only user? We recommend the <button>{bitcoinOnly} firmware</button>.',
        description:
            'Main text on firmware page for devices in bootloader mode, i.e. when Suite cannot determine current firmware type',
        id: 'TR_FIRMWARE_SUBHEADING_UNKNOWN',
    },
    TR_FIRMWARE_SUBHEADING_BITCOIN_ONLY_DEVICE: {
        defaultMessage:
            'Your Trezor ships without firmware for security reasons. To start using it safely, install the latest Bitcoin-only firmware.',
        description: 'Main text on firmware page for Bitcoin-only devices without firmware',
        id: 'TR_FIRMWARE_SUBHEADING_BITCOIN_ONLY_DEVICE',
    },
    TR_FIRMWARE_SUBHEADING_BITCOIN: {
        defaultMessage: 'A lightweight firmware supporting Bitcoin-only operations.',
        description: 'Explanation of Bitcoin-only firmware in onboarding',
        id: 'TR_FIRMWARE_SUBHEADING_BITCOIN',
    },
    TR_CHANGE_FIRMWARE_TYPE_ANYTIME: {
        defaultMessage: 'You can change your firmware type anytime in device settings.',
        description: 'Info in onboarding',
        id: 'TR_CHANGE_FIRMWARE_TYPE_ANYTIME',
    },
    TR_FIRMWARE_VERSION: {
        defaultMessage: 'Version',
        id: 'TR_FIRMWARE_VERSION',
    },
    TR_FIRMWARE_TYPE: {
        defaultMessage: 'Type',
        id: 'TR_FIRMWARE_TYPE',
    },
    TR_FIRMWARE_VALIDATION_UNRECOGNIZED_FORMAT: {
        defaultMessage: 'Unrecognized firmware image type',
        id: 'TR_FIRMWARE_VALIDATION_UNRECOGNIZED_FORMAT',
    },
    TR_FIRMWARE_VALIDATION_UNMATCHING_DEVICE: {
        defaultMessage: 'Firmware does not match your device',
        id: 'TR_FIRMWARE_VALIDATION_UNMATCHING_DEVICE',
    },
    TR_FIRMWARE_VALIDATION_TOO_OLD: {
        defaultMessage: 'Firmware is too old for your device',
        id: 'TR_FIRMWARE_VALIDATION_TOO_OLD',
    },
    TR_FIRMWARE_VALIDATION_T1_V2: {
        defaultMessage: 'You need to upgrade to bootloader 1.8.0 first',
        id: 'TR_FIRMWARE_VALIDATION_T1_V2',
    },
    TR_FIRST_SEEN: {
        defaultMessage: 'First seen',
        id: 'TR_FIRST_SEEN',
    },
    TR_FOR_EASIER_AND_SAFER_INPUT: {
        defaultMessage: 'Hold the QR code in front of your computer webcam.',
        id: 'TR_FOR_EASIER_AND_SAFER_INPUT',
    },
    TR_GATHERING_INFO: {
        defaultMessage: 'Gathering info...',
        id: 'TR_GATHERING_INFO',
    },
    TR_GENERAL: {
        defaultMessage: 'Application',
        description: 'Category in Settings',
        id: 'TR_GENERAL',
    },
    TR_SKIP_PIN: {
        defaultMessage: 'Skip',
        id: 'TR_SKIP_PIN',
    },
    TR_SKIP_PIN_DESCRIPTION: {
        defaultMessage:
            'A PIN prevents unauthorized access to your Trezor. Without it, anyone with your Trezor can access your funds.',
        id: 'TR_SKIP_PIN_DESCRIPTION',
    },
    TR_SKIP_BACKUP: {
        defaultMessage: 'Skip',
        id: 'TR_SKIP_BACKUP',
    },
    TR_SKIP_BACKUP_HEADER: {
        defaultMessage: 'Skip wallet backup',
        id: 'TR_SKIP_BACKUP_HEADER',
    },
    TR_SKIP_BACKUP_DESCRIPTION: {
        defaultMessage:
            'A wallet backup lets you recover your assets if your Trezor gets lost, stolen, or damaged. Without a wallet backup, you could lose access to your assets permanently.',
        id: 'TR_SKIP_BACKUP_DESCRIPTION',
    },
    TR_DONT_SKIP: {
        defaultMessage: "Don't skip",
        id: 'TR_DONT_SKIP',
    },
    TR_ONBOARDING_DATA_COLLECTION_HEADING: {
        id: 'TR_ONBOARDING_DATA_COLLECTION_HEADING',
        defaultMessage: 'Anonymous data collection',
    },
    TR_ONBOARDING_DATA_COLLECTION_DESCRIPTION: {
        id: 'TR_ONBOARDING_DATA_COLLECTION_DESCRIPTION',
        defaultMessage:
            'All data collected is anonymous and is used to improve product performance and development. More in <analytics>technical documentation</analytics> and <tos>Terms & Conditions</tos>.',
    },
    TR_HOLOGRAM_STEP_HEADING: {
        defaultMessage: "Verify your Trezor's seal",
        description: 'Heading on hologram step page',
        id: 'TR_HOLOGRAM_STEP_HEADING',
    },
    TR_HOLOGRAM_STEP_SUBHEADING: {
        defaultMessage: 'Make sure the holographic seal protecting your device was intact.',
        description: 'Subheading on hologram step page',
        id: 'TR_HOLOGRAM_STEP_SUBHEADING',
    },
    TR_HOLOGRAM_T2B1_NEW_SEAL: {
        defaultMessage:
            'The holographic seal of Trezor Safe 3 was updated in April 2024. Devices manufactured after this date feature the updated seal, as depicted at the bottom of the image. However, older-produced devices may still carry the original security seal.',
        id: 'TR_HOLOGRAM_T2B1_NEW_SEAL',
    },
    TR_IF_YOUR_DEVICE_IS_EVER_LOST: {
        defaultMessage:
            'If your Trezor gets lost, stolen, or damaged, your funds may be permanently lost.',
        id: 'TR_IF_YOUR_DEVICE_IS_EVER_LOST',
    },
    TR_INCOMING: {
        defaultMessage: 'Incoming',
        id: 'TR_INCOMING',
    },
    TR_INSTALL: {
        defaultMessage: 'Install firmware',
        description: 'Install button',
        id: 'TR_INSTALL',
    },
    TR_INSTALL_REGULAR: {
        defaultMessage: 'Install {regular} firmware',
        description: 'Install button for Regular firmware',
        id: 'TR_INSTALL_REGULAR',
    },
    TR_INSTALL_BITCOIN_ONLY: {
        defaultMessage: 'Install {bitcoinOnly}',
        description: 'Install button for Bitcoin-only firmware',
        id: 'TR_INSTALL_BITCOIN_ONLY',
    },
    TR_FIRMWARE_TYPE_REGULAR: {
        defaultMessage: 'Universal',
        description: 'UI name of regular firmware type.',
        id: 'TR_FIRMWARE_TYPE_REGULAR',
    },
    TR_FIRMWARE_TYPE_BITCOIN_ONLY: {
        defaultMessage: 'Bitcoin-only',
        description: 'UI name of Bitcoin-only firmware type.',
        id: 'TR_FIRMWARE_TYPE_BITCOIN_ONLY',
    },
    TR_LABELING: {
        defaultMessage: 'Labeling',
        id: 'TR_LABELING',
    },
    TR_PRIVACY: {
        defaultMessage: 'Privacy',
        id: 'TR_PRIVACY',
    },
    TR_SECURITY: {
        defaultMessage: 'Security',
        id: 'TR_SECURITY',
    },
    TR_MEV: {
        defaultMessage: 'MEV protection',
        id: 'TR_MEV',
    },
    TR_MEV_DESCRIPTION: {
        defaultMessage:
            'Stay safe and secure fair prices by preventing others from interfering with your transactions.',
        id: 'TR_MEV_DESCRIPTION',
    },
    TR_MEV_AVAILABLE_ON: {
        defaultMessage: 'Available on {supportedNetworks}.',
        id: 'TR_MEV_AVAILABLE_ON',
    },
    TR_NETWORK_RESERVE: {
        defaultMessage: 'Network reserve',
        id: 'TR_NETWORK_RESERVE',
    },
    TR_NETWORK_RESERVE_DESCRIPTION: {
        defaultMessage:
            'Reserve a small amount of the native token to cover any extra network fees when you send, swap, or sell your assets.',
        id: 'TR_NETWORK_RESERVE_DESCRIPTION',
    },
    TR_SETTINGS_ADVANCED: {
        defaultMessage: 'Advanced',
        id: 'TR_SETTINGS_ADVANCED',
    },
    TR_DUST_PHISHING_PROTECTION: {
        defaultMessage: 'Dust phishing protection',
        id: 'TR_DUST_PHISHING_PROTECTION',
    },
    TR_DUST_PHISHING_PROTECTION_DESCRIPTION: {
        defaultMessage:
            'Hide suspicious microtransactions used in scams from your transaction history.',
        id: 'TR_DUST_PHISHING_PROTECTION_DESCRIPTION',
    },
    TR_DUST_PHISHING_THRESHOLD: {
        id: 'TR_DUST_PHISHING_THRESHOLD',
        defaultMessage: 'Dust phishing threshold',
    },
    TR_DUST_PHISHING_THRESHOLD_DESCRIPTION: {
        id: 'TR_DUST_PHISHING_THRESHOLD_DESCRIPTION',
        defaultMessage:
            'Set a dust phishing threshold to mark transactions below this amount as suspicious and hide them.',
    },
    TR_DUST_PHISHING_ERROR_NUMBER: {
        id: 'TR_DUST_PHISHING_ERROR_NUMBER',
        defaultMessage: 'Enter a valid number',
    },
    TR_DUST_PHISHING_ERROR_POSITIVE: {
        id: 'TR_DUST_PHISHING_ERROR_POSITIVE',
        defaultMessage: 'Dust threshold must be a positive number',
    },
    TR_DUST_PHISHING_ERROR_EMPTY: {
        id: 'TR_DUST_PHISHING_ERROR_EMPTY',
        defaultMessage: "Dust threshold can't be empty",
    },
    TR_GAP_LIMIT_ERROR_POSITIVE: {
        id: 'TR_GAP_LIMIT_ERROR_POSITIVE',
        defaultMessage: 'Gap limit must be a positive number',
    },
    TR_GAP_LIMIT_ERROR_TOO_LOW: {
        id: 'TR_GAP_LIMIT_ERROR_TOO_LOW',
        defaultMessage: 'Gap limit must be at least {min}',
    },
    TR_CONFIRM_AUTO_EJECT: {
        defaultMessage: 'Enable auto-eject',
        id: 'TR_CONFIRM_AUTO_EJECT',
    },
    TR_AUTO_EJECT: {
        defaultMessage: 'Auto-eject wallets',
        id: 'TR_AUTO_EJECT',
    },
    TR_AUTO_EJECT_DESCRIPTION: {
        defaultMessage:
            'Automatically eject all wallets when you disconnect your Trezor. Your balances are hidden in Trezor Suite until you reconnect your device.',
        id: 'TR_AUTO_EJECT_DESCRIPTION',
    },
    TR_AUTO_EJECT_CONFIRMATION_DESCRIPTION: {
        defaultMessage:
            "Your wallets and balances won't be visible in Trezor Suite until you reconnect your Trezor.",
        id: 'TR_AUTO_EJECT_CONFIRMATION_DESCRIPTION',
    },
    TR_AUTO_EJECT_CONFIRMATION_TITLE: {
        defaultMessage: 'Enable auto-eject?',
        id: 'TR_AUTO_EJECT_CONFIRMATION_TITLE',
    },
    TR_LANGUAGE: {
        defaultMessage: 'Language',
        id: 'TR_LANGUAGE',
    },
    TR_LANGUAGE_DESCRIPTION: {
        defaultMessage:
            'A big thanks to the Trezor community for helping out with this translation. You can always refer to one of the official languages if needed.',
        id: 'TR_LANGUAGE_DESCRIPTION',
    },
    TR_LANGUAGE_CREDITS: {
        defaultMessage: 'See credits',
        id: 'TR_LANGUAGE_CREDITS',
    },
    TR_OFFICIAL_LANGUAGES: {
        defaultMessage: 'Official',
        id: 'TR_OFFICIAL_LANGUAGES',
    },
    TR_COMMUNITY_LANGUAGES: {
        defaultMessage: 'Community',
        id: 'TR_COMMUNITY_LANGUAGES',
    },
    TR_TOKEN_UNRECOGNIZED_BY_TREZOR: {
        defaultMessage: 'Unrecognized tokens',
        id: 'TR_TOKEN_UNRECOGNIZED_BY_TREZOR',
    },
    TR_TOKEN_UNRECOGNIZED_BY_TREZOR_TOOLTIP: {
        defaultMessage: "Proceed with caution. We don't recognize this token. It may be unsafe.",
        id: 'TR_TOKEN_UNRECOGNIZED_BY_TREZOR_TOOLTIP',
    },
    TR_COLLECTIONS_UNRECOGNIZED_BY_TREZOR: {
        defaultMessage: 'Unrecognized collections',
        id: 'TR_COLLECTIONS_UNRECOGNIZED_BY_TREZOR',
    },
    TR_NFT_UNRECOGNIZED_BY_TREZOR_TOOLTIP: {
        defaultMessage: "Proceed with caution. We don't recognize this NFT. It may be unsafe.",
        id: 'TR_NFT_UNRECOGNIZED_BY_TREZOR_TOOLTIP',
    },
    TR_LEARN: {
        defaultMessage: 'Learn',
        description: 'Link to Suite Guide.',
        id: 'TR_LEARN',
    },
    TR_LEARN_MORE: {
        defaultMessage: 'Learn more',
        description: 'Link to Trezor wiki.',
        id: 'TR_LEARN_MORE',
    },
    TR_ACCOUNT_TYPE_LEGACY: {
        defaultMessage: 'Legacy',
        id: 'TR_ACCOUNT_TYPE_LEGACY',
        dynamic: true,
    },
    TR_ACCOUNT_TYPE_TAPROOT: {
        defaultMessage: 'Taproot',
        id: 'TR_ACCOUNT_TYPE_TAPROOT',
        dynamic: true,
    },
    TR_ACCOUNT_TYPE_COINJOIN: {
        defaultMessage: 'Coinjoin',
        id: 'TR_ACCOUNT_TYPE_COINJOIN',
        dynamic: true,
    },
    TR_ACCOUNT_TYPE_LEDGER: {
        defaultMessage: 'Ledger',
        id: 'TR_ACCOUNT_TYPE_LEDGER',
        dynamic: true,
    },
    TR_ACCOUNT_TYPE_ROOT: {
        defaultMessage: 'Root',
        id: 'TR_ACCOUNT_TYPE_ROOT',
        dynamic: true,
    },
    TR_ACCOUNT_TYPE_IMPORTED: {
        defaultMessage: 'Imported',
        id: 'TR_ACCOUNT_TYPE_IMPORTED',
        dynamic: true,
    },
    TR_ACCOUNT_TYPE_DEFAULT: {
        defaultMessage: 'Default',
        id: 'TR_ACCOUNT_TYPE_DEFAULT',
        dynamic: true,
    },
    TR_ACCOUNT_TYPE_SEGWIT: {
        defaultMessage: 'Legacy SegWit',
        id: 'TR_ACCOUNT_TYPE_SEGWIT',
        dynamic: true,
    },
    TR_LOG: {
        defaultMessage: 'Application log',
        description: 'application event and error',
        id: 'TR_LOG',
    },
    TR_SHOW_LOG: {
        id: 'TR_SHOW_LOG',
        defaultMessage: 'Show log',
    },
    TR_LOG_DESCRIPTION: {
        id: 'TR_LOG_DESCRIPTION',
        defaultMessage:
            'Use this log to access essential technical information about Trezor Suite, which may be needed when contacting Trezor Support.',
    },
    TR_MAXIMUM_PIN_LENGTH: {
        defaultMessage: 'Enter up to 50 digits.',
        id: 'TR_MAXIMUM_PIN_LENGTH',
    },
    TR_MESSAGE: {
        defaultMessage: 'Message',
        description: 'Used as a label for message input field in Sign and Verify form',
        id: 'TR_MESSAGE',
    },
    TR_MINED_TIME: {
        defaultMessage: 'Mined Time',
        id: 'TR_MINED_TIME',
    },
    TR_NAV_RECEIVE: {
        defaultMessage: 'Receive',
        description: 'Title of the navigation tab that contains the account address',
        id: 'TR_NAV_RECEIVE',
    },
    TR_NAV_SEND: {
        defaultMessage: 'Send',
        description: 'Title of the navigation tab that contains a form for sending funds',
        id: 'TR_NAV_SEND',
    },
    TR_NAV_DETAILS: {
        defaultMessage: 'Details',
        id: 'TR_NAV_DETAILS',
    },
    TR_NAV_TOKENS: {
        defaultMessage: 'Tokens',
        id: 'TR_NAV_TOKENS',
    },
    TR_NAV_INACTIVE_TOKENS: {
        defaultMessage: 'Inactive tokens',
        id: 'TR_NAV_INACTIVE_TOKENS',
    },
    TR_NAV_COLLECTIONS: {
        defaultMessage: 'Collections',
        id: 'TR_NAV_COLLECTIONS',
    },
    TR_NAV_NFTS: {
        defaultMessage: 'NFTs',
        id: 'TR_NAV_NFTS',
    },
    TR_NAV_SIGN_AND_VERIFY: {
        defaultMessage: 'Sign & verify',
        description:
            'Title of the navigation tab that contains a form for signing and verifying messages',
        id: 'TR_NAV_SIGN_AND_VERIFY',
    },
    TR_NAV_TRANSACTIONS: {
        defaultMessage: 'Overview',
        description: 'Title of the navigation tab that contains tx history.',
        id: 'TR_NAV_TRANSACTIONS',
    },
    TR_NAV_ANONYMIZE: {
        defaultMessage: 'Make coins private',
        description: 'Title of the coinjoin setup page.',
        id: 'TR_NAV_ANONYMIZE',
    },
    TR_INCLUDING_TOKENS: {
        defaultMessage: 'Including tokens',
        id: 'TR_INCLUDING_TOKENS',
    },
    TR_INCLUDING_TOKENS_AND_STAKING: {
        defaultMessage: 'Including tokens & staking',
        id: 'TR_INCLUDING_TOKENS_AND_STAKING',
    },
    TR_BALANCE_EXCLUDES_TOKENS: {
        defaultMessage: "Tokens aren't included in the balance.",
        id: 'TR_BALANCE_EXCLUDES_TOKENS',
    },
    TR_BALANCE_EXCLUDES_STAKING: {
        defaultMessage: "Staked {networkDisplaySymbol} isn't included in the balance.",
        id: 'TR_BALANCE_EXCLUDES_STAKING',
    },
    TR_BALANCE_EXCLUDES_TOKENS_AND_STAKING: {
        defaultMessage: "Tokens and staked {networkDisplaySymbol} aren't included in the balance.",
        id: 'TR_BALANCE_EXCLUDES_TOKENS_AND_STAKING',
    },
    TR_NETWORK_TITLE: {
        defaultMessage: 'Network',
        id: 'TR_NETWORK_TITLE',
    },
    TR_NETWORK_TESTNET: {
        defaultMessage: 'This transaction is on a testnet network',
        id: 'TR_NETWORK_TESTNET',
    },
    TR_NETWORK_PRIVACY_BITCOIN: {
        defaultMessage: 'Privacy',
        id: 'TR_NETWORK_PRIVACY_BITCOIN',
    },
    TR_NETWORK_PRIVACY_BITCOIN_TESTNET: {
        defaultMessage: 'Privacy Testnet',
        id: 'TR_NETWORK_PRIVACY_BITCOIN_TESTNET',
    },
    TR_NETWORK_PRIVACY_BITCOIN_REGTEST: {
        defaultMessage: 'Privacy Regtest',
        id: 'TR_NETWORK_PRIVACY_BITCOIN_REGTEST',
    },
    TR_SOLANA_DEVNET_SHORTCUT_WARNING: {
        defaultMessage:
            'DSOL will display SOL on your Trezor due to network limitations. Check the provided blockhash on Devnet explorer if you want to verify the transaction network.',
        id: 'TR_SOLANA_DEVNET_SHORTCUT_WARNING',
    },
    TR_NO_PASSPHRASE_WALLET: {
        defaultMessage: 'Standard wallet',
        id: 'TR_NO_PASSPHRASE_WALLET',
    },
    TR_NORTH: {
        defaultMessage: 'North',
        id: 'TR_NORTH',
    },
    TR_ACCOUNT_IS_EMPTY_DESCRIPTION: {
        defaultMessage: 'Get started by buying or receiving {network}.',
        id: 'TR_ACCOUNT_IS_EMPTY_DESCRIPTION',
    },
    TR_ACCOUNT_WITH_TOKENS_IS_EMPTY_DESCRIPTION: {
        defaultMessage:
            'Get started by buying or receiving {networkDisplaySymbol} or any token on the {networkName} network.',
        id: 'TR_ACCOUNT_WITH_TOKENS_IS_EMPTY_DESCRIPTION',
    },
    TR_ACCOUNT_IS_EMPTY_RECEIVE_DESCRIPTION: {
        defaultMessage: 'Get started by receiving {network}.',
        id: 'TR_ACCOUNT_IS_EMPTY_RECEIVE_DESCRIPTION',
    },
    TR_ACCOUNT_WITH_TOKENS_IS_EMPTY_RECEIVE_DESCRIPTION: {
        defaultMessage:
            'Get started by receiving {networkDisplaySymbol} or any token on the {networkName} network.',
        id: 'TR_ACCOUNT_WITH_TOKENS_IS_EMPTY_RECEIVE_DESCRIPTION',
    },
    TR_GENERIC_ERROR_TITLE: {
        defaultMessage: 'Something went wrong',
        description: 'Generic error message title',
        id: 'TR_GENERIC_ERROR_TITLE',
    },
    TR_FW_INSTALLATION_FAILED: {
        defaultMessage: 'Installation failed',
        id: 'TR_FW_INSTALLATION_FAILED',
    },
    TR_OUTGOING: {
        defaultMessage: 'Outgoing',
        id: 'TR_OUTGOING',
    },
    TR_PASSPHRASE_CASE_SENSITIVE: {
        defaultMessage: 'Passphrases are case-sensitive',
        id: 'TR_PASSPHRASE_CASE_SENSITIVE',
    },
    TR_PASSPHRASE_CAPS_LOCK_ON: {
        defaultMessage: 'Caps Lock is on',
        id: 'TR_PASSPHRASE_CAPS_LOCK_ON',
    },
    TR_PASSPHRASE_TOO_LONG: {
        defaultMessage: 'Passphrase length exceeds the allowed limit.',
        id: 'TR_PASSPHRASE_TOO_LONG',
    },
    TR_PASSPHRASE_WALLET: {
        defaultMessage: 'Passphrase wallet #{id}',
        id: 'TR_PASSPHRASE_WALLET',
    },
    TR_PASSPHRASE_MISMATCH: {
        defaultMessage: 'Passphrase mismatch',
        id: 'TR_PASSPHRASE_MISMATCH',
    },
    TR_PASSPHRASE_MISMATCH_DESCRIPTION: {
        defaultMessage:
            "The passphrases didn't match. For security, start over and enter them correctly.",
        id: 'TR_PASSPHRASE_MISMATCH_DESCRIPTION',
    },
    TR_PASSPHRASE_MISMATCH_START_OVER: {
        defaultMessage: 'Start over',
        id: 'TR_PASSPHRASE_MISMATCH_START_OVER',
    },
    TR_PENDING_TX_HEADING: {
        defaultMessage: 'Pending {count, plural, one {transaction} other {transactions}}',
        description: 'Heading for the list of pending transactions',
        id: 'TR_PENDING_TX_HEADING',
    },
    TR_PIN_HEADING_FIRST: {
        defaultMessage: 'Set new PIN',
        description: 'Heading in PIN page when entering PIN for the first time',
        id: 'TR_PIN_HEADING_FIRST',
    },
    TR_PIN_HEADING_REPEAT: {
        defaultMessage: 'Re-enter PIN',
        description: 'Heading in PIN page when repeating PIN',
        id: 'TR_PIN_HEADING_REPEAT',
    },
    TR_PIN_SUBHEADING: {
        defaultMessage:
            'Use 6 or more digits for a strong PIN. Avoid obvious choices like birthdays. The keypad on your Trezor device changes position each time, so no one can see what you type.',
        description: 'Subheading on PIN page',
        id: 'TR_PIN_SUBHEADING',
    },
    TR_PIN_SETUP_HEADING: {
        defaultMessage: 'Set a PIN',
        id: 'TR_PIN_SETUP_HEADING',
    },
    TR_PIN_SETUP_PURPOSE: {
        defaultMessage: 'Your PIN stops other people from using your Trezor.',
        id: 'TR_PIN_SETUP_PURPOSE',
    },
    TR_PIN_SETUP_TIP_STRENGTH: {
        defaultMessage: 'Make it hard to guess.',
        id: 'TR_PIN_SETUP_TIP_STRENGTH',
    },
    TR_PIN_SETUP_TIP_STRENGTH_DESCRIPTION: {
        defaultMessage: 'Avoid obvious numbers like birthdays, years or 123456.',
        id: 'TR_PIN_SETUP_TIP_STRENGTH_DESCRIPTION',
    },
    TR_PIN_SETUP_TIP_SETTINGS: {
        defaultMessage: 'Change it anytime.',
        id: 'TR_PIN_SETUP_TIP_SETTINGS',
    },
    TR_PIN_SETUP_TIP_SETTINGS_DESCRIPTION: {
        defaultMessage: 'You can change your PIN later in Settings.',
        id: 'TR_PIN_SETUP_TIP_SETTINGS_DESCRIPTION',
    },
    TR_PIN_SETUP_TIP_KEYPAD: {
        defaultMessage: 'The numbers change places.',
        id: 'TR_PIN_SETUP_TIP_KEYPAD',
    },
    TR_PIN_SETUP_TIP_KEYPAD_DESCRIPTION: {
        defaultMessage:
            'They change position on your Trezor, making it harder for others to see what you enter.',
        id: 'TR_PIN_SETUP_TIP_KEYPAD_DESCRIPTION',
    },
    TR_PLEASE_ALLOW_YOUR_CAMERA: {
        defaultMessage: 'Enable your camera to scan QR codes.',
        id: 'TR_PLEASE_ALLOW_YOUR_CAMERA',
    },
    TR_PLEASE_CONNECT_YOUR_DEVICE: {
        defaultMessage: 'Connect your Trezor to continue with the verification process.',
        id: 'TR_PLEASE_CONNECT_YOUR_DEVICE',
    },
    TR_PLEASE_ENABLE_PASSPHRASE: {
        defaultMessage: 'Enable the passphrase feature to continue with the verification process.',
        id: 'TR_PLEASE_ENABLE_PASSPHRASE',
    },
    TR_BASE_CURRENCY: {
        defaultMessage: 'Currency',
        id: 'TR_BASE_CURRENCY',
    },
    TR_BASE_CURRENCY_FIAT: {
        defaultMessage: 'Fiat',
        id: 'TR_BASE_CURRENCY_FIAT',
    },
    TR_BASE_CURRENCY_VALUABLES: {
        defaultMessage: 'Commodities',
        id: 'TR_BASE_CURRENCY_VALUABLES',
    },
    TR_CURRENCY: {
        defaultMessage: 'Currency',
        id: 'TR_CURRENCY',
    },
    TR_SEARCH_CURRENCY_PLACEHOLDER: {
        defaultMessage: 'Search currency or ticker',
        id: 'TR_SEARCH_CURRENCY_PLACEHOLDER',
    },
    TR_CURRENCY_NOT_FOUND: {
        defaultMessage: 'Currency not found',
        id: 'TR_CURRENCY_NOT_FOUND',
    },
    TR_CURRENCY_NOT_FOUND_DESCRIPTION: {
        defaultMessage: 'Try a different search or select a currency from the list.',
        id: 'TR_CURRENCY_NOT_FOUND_DESCRIPTION',
    },
    TR_RANDOM_SEED_WORDS_DISCLAIMER: {
        defaultMessage:
            "You may be asked to type some words that aren't part of your wallet backup as an additional security measure.",
        description:
            'User is instructed to enter words from seed (backup) into the form in browser',
        id: 'TR_RANDOM_SEED_WORDS_DISCLAIMER',
    },
    TR_RECEIVE: {
        defaultMessage: 'Receive',
        id: 'TR_RECEIVE',
    },
    TR_GLOBAL_RECEIVE_ACCOUNTS_TAB: {
        defaultMessage: 'Accounts',
        id: 'TR_GLOBAL_RECEIVE_ACCOUNTS_TAB',
    },
    TR_GLOBAL_RECEIVE_ALL_ASSETS: {
        defaultMessage: 'All assets',
        id: 'TR_GLOBAL_RECEIVE_ALL_ASSETS',
    },
    TR_GLOBAL_RECEIVE_ASSETS_TAB: {
        defaultMessage: 'Assets',
        id: 'TR_GLOBAL_RECEIVE_ASSETS_TAB',
    },
    TR_GLOBAL_RECEIVE_ASSET_ON_NETWORK: {
        defaultMessage: '{asset} on {network}',
        id: 'TR_GLOBAL_RECEIVE_ASSET_ON_NETWORK',
    },
    TR_GLOBAL_RECEIVE_DESCRIPTION: {
        defaultMessage: 'Select the <a>right network</a> to receive your assets',
        id: 'TR_GLOBAL_RECEIVE_DESCRIPTION',
    },
    TR_GLOBAL_RECEIVE_GETTING_ACCOUNT_READY: {
        defaultMessage: 'Getting your account ready',
        id: 'TR_GLOBAL_RECEIVE_GETTING_ACCOUNT_READY',
    },
    TR_GLOBAL_RECEIVE_NO_ACCOUNT_FOUND: {
        defaultMessage: 'No receive account was found for the selected network.',
        id: 'TR_GLOBAL_RECEIVE_NO_ACCOUNT_FOUND',
    },
    TR_GLOBAL_RECEIVE_NO_ASSETS_RESULTS_DESCRIPTION: {
        defaultMessage:
            'If the token uses a network supported by Trezor Suite, you can receive it using that network account instead.',
        id: 'TR_GLOBAL_RECEIVE_NO_ASSETS_RESULTS_DESCRIPTION',
    },
    TR_GLOBAL_RECEIVE_NO_RESULTS: {
        defaultMessage: 'No results',
        id: 'TR_GLOBAL_RECEIVE_NO_RESULTS',
    },
    TR_GLOBAL_RECEIVE_NO_RESULTS_DESCRIPTION: {
        defaultMessage: 'Check the spelling or try different keywords.',
        id: 'TR_GLOBAL_RECEIVE_NO_RESULTS_DESCRIPTION',
    },
    TR_GLOBAL_RECEIVE_SEARCH_ASSETS: {
        defaultMessage: 'Search by name or symbol',
        id: 'TR_GLOBAL_RECEIVE_SEARCH_ASSETS',
    },
    TR_GLOBAL_RECEIVE_SELECT_ACCOUNT: {
        defaultMessage: 'Select receive account:',
        id: 'TR_GLOBAL_RECEIVE_SELECT_ACCOUNT',
    },
    TR_GLOBAL_RECEIVE_SETUP_DESCRIPTION: {
        defaultMessage: 'Turning on the {network} network and checking for your account.',
        id: 'TR_GLOBAL_RECEIVE_SETUP_DESCRIPTION',
    },
    TR_GLOBAL_RECEIVE_VIEW_ACCOUNTS: {
        defaultMessage: 'View accounts',
        id: 'TR_GLOBAL_RECEIVE_VIEW_ACCOUNTS',
    },
    TR_RECEIVE_SEARCH: {
        defaultMessage: 'Search account',
        id: 'TR_RECEIVE_SEARCH',
    },
    TR_RECEIVE_NETWORK: {
        defaultMessage: 'Receive {networkDisplaySymbol}',
        id: 'TR_RECEIVE_NETWORK',
    },
    TR_SEND_SEARCH: {
        defaultMessage: 'Search account',
        id: 'TR_SEND_SEARCH',
    },
    TR_BUY_NETWORK: {
        defaultMessage: 'Buy {networkDisplaySymbol}',
        id: 'TR_BUY_NETWORK',
    },
    TR_TAPROOT_BANNER_TITLE: {
        defaultMessage: 'Taproot accounts',
        id: 'TR_TAPROOT_BANNER_TITLE',
    },
    TR_TAPROOT_BANNER_POINT_1: {
        defaultMessage: 'Lowercase letters only: lower chance of any reviewing errors',
        id: 'TR_TAPROOT_BANNER_POINT_1',
    },
    TR_TAPROOT_BANNER_POINT_2: {
        defaultMessage: 'Improved privacy for all bitcoin transactions',
        id: 'TR_TAPROOT_BANNER_POINT_2',
    },
    TR_GOT_IT: {
        defaultMessage: 'Got it',
        id: 'TR_GOT_IT',
    },
    TR_RECONNECT_HEADER: {
        defaultMessage: 'Reconnect your Trezor',
        id: 'TR_RECONNECT_HEADER',
    },
    TR_RECOVER_SUBHEADING_COMPUTER: {
        defaultMessage: 'Select the number of words in your wallet backup.',
        description: 'Subheading in recover page. Basic info about recovery',
        id: 'TR_RECOVER_SUBHEADING_COMPUTER',
    },
    TR_RECOVER_SUBHEADING_TOUCH: {
        defaultMessage:
            "The entire wallet recovery process is completed using your Trezor's touchscreen.",
        description: 'Subheading in recover page. Basic info about recovery',
        id: 'TR_RECOVER_SUBHEADING_TOUCH',
    },
    TR_RECOVER_SUBHEADING_BUTTONS: {
        defaultMessage:
            "The entire wallet recovery process is completed on your Trezor's screen using the two-button pad.",
        description: 'Subheading in recover page. Basic info about recovery',
        id: 'TR_RECOVER_SUBHEADING_BUTTONS',
    },
    TR_RECOVERY_SOURCE_WARNING_TITLE: {
        defaultMessage: 'Was this wallet created on a Trezor?',
        id: 'TR_RECOVERY_SOURCE_WARNING_TITLE',
    },
    TR_RECOVERY_SOURCE_WARNING_DESCRIPTION: {
        defaultMessage:
            'A wallet created elsewhere may not have the same security as one created on your Trezor. If you are unsure, we recommend setting up a new wallet here and moving your funds to it.',
        id: 'TR_RECOVERY_SOURCE_WARNING_DESCRIPTION',
    },
    TR_RECOVERY_ERROR: {
        defaultMessage: 'Wallet recovery failed: {error}',
        description: 'Error during recovery. For example wrong word retyped or device disconnected',
        id: 'TR_RECOVERY_ERROR',
    },
    TR_CHECK_RECOVERY_SEED_DESCRIPTION: {
        defaultMessage: 'Perform a simulated recovery to verify your wallet backup.',
        id: 'TR_CHECK_RECOVERY_SEED_DESCRIPTION',
    },
    TR_BIO_AUTH_NOT_AVAILABLE_TOOLTIP_CONTENT: {
        id: 'TR_BIO_AUTH_NOT_AVAILABLE_TOOLTIP_CONTENT',
        defaultMessage:
            "Biometric authentication isn't currently available. Try restarting your computer, or open Trezor Suite on another device. If that doesn't help, reinstall the app and reconnect your Trezor.",
    },
    TR_RECOVERY_TYPES_DESCRIPTION: {
        defaultMessage:
            "Both methods are secure. Select advanced recovery if you prefer entering your wallet backup on your Trezor's screen.",
        description:
            'There are two methods of recovery for T1B1. This is a short explanation text.',
        id: 'TR_RECOVERY_TYPES_DESCRIPTION',
    },
    TR_RECOVERY_TYPES_DESCRIPTION_24_T1B1_ONLY: {
        defaultMessage:
            "Standard recovery is secure and efficient. Select advanced recovery if you prefer entering your wallet backup on your Trezor's screen. <a>Learn more</a>",
        description:
            'The updated recovery types description for T1B1 with standard or advanced recovery for 24 words backup. It is a short explanation text.',
        id: 'TR_RECOVERY_TYPES_DESCRIPTION_24_T1B1_ONLY',
    },
    TR_RETRY: {
        defaultMessage: 'Retry',
        description: 'Retry button',
        id: 'TR_RETRY',
    },
    TR_SCAN_QR_CODE: {
        defaultMessage: 'Scan QR code',
        description: 'Title for the Scan QR modal dialog',
        id: 'TR_SCAN_QR_CODE',
    },
    TR_QR_TAB_CAMERA: {
        defaultMessage: 'Camera',
        description: 'Tab label for camera QR scanning',
        id: 'TR_QR_TAB_CAMERA',
    },
    TR_QR_TAB_IMAGE: {
        defaultMessage: 'Image',
        description: 'Tab label for image QR scanning',
        id: 'TR_QR_TAB_IMAGE',
    },
    TR_QR_PASTE_HINT: {
        defaultMessage: 'You can also paste an image from the clipboard.',
        description: 'Hint about pasting QR code image from clipboard',
        id: 'TR_QR_PASTE_HINT',
    },
    TR_QR_DECODING: {
        defaultMessage: 'Decoding QR code...',
        description: 'Loading message while decoding QR from image',
        id: 'TR_QR_DECODING',
    },
    TR_QR_NOT_FOUND: {
        defaultMessage: 'No QR code found in the image',
        description: 'Error when QR code cannot be decoded from image',
        id: 'TR_QR_NOT_FOUND',
    },
    TR_SELECT_DEVICE: {
        defaultMessage: 'Select device',
        id: 'TR_SELECT_DEVICE',
    },
    TR_SELECT_DEVICE_SHORT: {
        defaultMessage: 'Select',
        id: 'TR_SELECT_DEVICE_SHORT',
    },
    TR_CONTINUE_SETUP: {
        defaultMessage: 'Set up my Trezor',
        id: 'TR_CONTINUE_SETUP',
    },
    TR_SET_PIN: {
        defaultMessage: 'Set PIN',
        description: 'Button text',
        id: 'TR_SET_PIN',
    },
    TR_PASSWORD_MANAGER: {
        defaultMessage: 'Migrate Dropbox passwords',
        id: 'TR_PASSWORD_MANAGER',
    },
    TR_SETTINGS: {
        defaultMessage: 'Settings',
        id: 'TR_SETTINGS',
    },
    TR_SETTINGS_SAME_AS_SYSTEM: {
        defaultMessage: 'System',
        id: 'TR_SETTINGS_SAME_AS_SYSTEM',
    },
    TR_SETTINGS_DEVICE_BANNER_TITLE_DISCONNECTED: {
        defaultMessage: 'Trezor disconnected',
        id: 'TR_SETTINGS_DEVICE_BANNER_TITLE_DISCONNECTED',
    },
    TR_SETTINGS_DEVICE_BANNER_DESCRIPTION_DISCONNECTED: {
        defaultMessage: 'Connect & unlock your Trezor to change settings.',
        id: 'TR_SETTINGS_DEVICE_BANNER_DESCRIPTION_DISCONNECTED',
    },
    TR_SETTINGS_DEVICE_BANNER_TITLE_UNAVAILABLE: {
        defaultMessage: 'Your Trezor is in an incorrect state',
        id: 'TR_SETTINGS_DEVICE_BANNER_TITLE_UNAVAILABLE',
    },
    TR_SETTINGS_DEVICE_BANNER_DESCRIPTION_UNAVAILABLE: {
        defaultMessage: "Device settings can't be changed in the current state",
        id: 'TR_SETTINGS_DEVICE_BANNER_DESCRIPTION_UNAVAILABLE',
    },
    TR_SETTINGS_DEVICE_BANNER_TITLE_BOOTLOADER: {
        defaultMessage: 'Other settings are unavailable in bootloader mode',
        id: 'TR_SETTINGS_DEVICE_BANNER_TITLE_BOOTLOADER',
    },
    TR_SETTINGS_DEVICE_BANNER_TITLE_REMEMBERED: {
        defaultMessage: 'Connect & unlock your Trezor to change settings.',
        id: 'TR_SETTINGS_DEVICE_BANNER_TITLE_REMEMBERED',
    },
    TR_SETTINGS_COINS_REGULAR_FIRMWARE_SUGGESTION: {
        defaultMessage: 'To access more assets, install <button>{regular}</button> firmware.',
        id: 'TR_SETTINGS_COINS_REGULAR_FIRMWARE_SUGGESTION',
    },
    TR_SETTINGS_COINS_BITCOIN_ONLY_FIRMWARE_SUGGESTION: {
        defaultMessage:
            'For Bitcoin-only wallet operations, install <button>{bitcoinOnly}</button> firmware.',
        id: 'TR_SETTINGS_COINS_BITCOIN_ONLY_FIRMWARE_SUGGESTION',
    },
    TR_CONTINUE_ANYWAY: {
        defaultMessage: 'Continue anyway',
        id: 'TR_CONTINUE_ANYWAY',
    },
    TR_SHOW_DETAILS_IN_BLOCK_EXPLORER: {
        defaultMessage: 'Show details in blockchain explorer',
        id: 'TR_SHOW_DETAILS_IN_BLOCK_EXPLORER',
    },
    TR_SHOW_UNVERIFIED_ADDRESS: {
        defaultMessage: 'Show unverified address',
        id: 'TR_SHOW_UNVERIFIED_ADDRESS',
        dynamic: true,
    },
    TR_SHOW_UNVERIFIED_XPUB: {
        defaultMessage: 'Show unverified public key',
        id: 'TR_SHOW_UNVERIFIED_XPUB',
    },
    TR_PROCEED_UNVERIFIED_ADDRESS: {
        defaultMessage: 'Proceed with unverified address',
        id: 'TR_PROCEED_UNVERIFIED_ADDRESS',
    },
    TR_SIGN: {
        defaultMessage: 'Sign',
        description: 'Sign button in Sign and Verify form',
        id: 'TR_SIGN',
    },
    TR_SIGN_MESSAGE: {
        defaultMessage: 'Sign message',
        description: 'Header for the Sign and Verify form',
        id: 'TR_SIGN_MESSAGE',
    },
    TR_SIGNATURE: {
        defaultMessage: 'Signature',
        description: 'Used as a label for signature input field in Sign and Verify form',
        id: 'TR_SIGNATURE',
    },
    TR_SIGNATURE_AFTER_SIGNING_PLACEHOLDER: {
        defaultMessage: 'Generated after signing',
        id: 'TR_SIGNATURE_AFTER_SIGNING_PLACEHOLDER',
    },
    TR_SIGNATURE_NOT_VALID: {
        defaultMessage: 'Invalid signature',
        description: 'Error of the signature field in the Verify form of Sign and Verify',
        id: 'TR_SIGNATURE_NOT_VALID',
    },
    TR_SIGNED_MESSAGE_BADGE: {
        defaultMessage: 'Message signed',
        description: 'Badge shown in the Sign and Verify form after a message was signed',
        id: 'TR_SIGNED_MESSAGE_BADGE',
    },
    TR_SKIP: {
        defaultMessage: 'Skip',
        description: 'Button. Skip one step',
        id: 'TR_SKIP',
    },
    TR_SKIP_UPDATE: {
        defaultMessage: 'Skip',
        id: 'TR_SKIP_UPDATE',
    },
    TR_SKIP_UPDATE_DESCRIPTION: {
        defaultMessage: 'Updating to the latest firmware helps keep your Trezor secure.',
        id: 'TR_SKIP_UPDATE_DESCRIPTION',
    },
    TR_SOLVE_ISSUE: {
        defaultMessage: 'Refresh',
        id: 'TR_SOLVE_ISSUE',
    },
    TR_THP_RESET_CREDENTIALS_SUCCESS: {
        defaultMessage: 'THP credentials have been reset. Reconnect your Trezor.',
        id: 'TR_THP_RESET_CREDENTIALS_SUCCESS',
    },
    TR_SIGN_TRANSACTION_TIMEOUT: {
        defaultMessage: 'Transaction signing has timed out.',
        id: 'TR_SIGN_TRANSACTION_TIMEOUT',
    },
    TR_THP_ENTER_ONE_TIME_CODE: {
        id: 'TR_THP_ENTER_ONE_TIME_CODE',
        defaultMessage: 'Enter the one-time security code',
    },
    TR_THP_INCORRECT_SECURITY_CODE: {
        id: 'TR_THP_INCORRECT_SECURITY_CODE',
        defaultMessage: 'Incorrect security code. Try again with a new code.',
    },
    TR_THP_GET_NEW_CODE: {
        id: 'TR_THP_GET_NEW_CODE',
        defaultMessage: 'Get new code',
    },
    TR_THP_CHECK_TREZOR_FOR_CODE: {
        id: 'TR_THP_CHECK_TREZOR_FOR_CODE',
        defaultMessage: 'Check your Trezor for the code.',
    },
    TR_THP_CREATE_SECURE_CONNECTION: {
        id: 'TR_THP_CREATE_SECURE_CONNECTION',
        defaultMessage: 'Create a secure connection',
    },
    TR_THP_CREATE_SECURE_CONNECTION_DESCRIPTION: {
        id: 'TR_THP_CREATE_SECURE_CONNECTION_DESCRIPTION',
        defaultMessage: 'Trezor Suite will create a secure connection to your Trezor.',
    },
    TR_THP_SECURELY_CONNECT_WITH_TREZOR: {
        id: 'TR_THP_SECURELY_CONNECT_WITH_TREZOR',
        defaultMessage: 'Securely connect with your Trezor',
    },
    TR_THP_SECURELY_AUTOCONNECT_WITH_TREZOR: {
        id: 'TR_THP_SECURELY_AUTOCONNECT_WITH_TREZOR',
        defaultMessage: 'Securely connect automatically with your Trezor',
    },
    TR_THP_CONFIRM_SECURE_CONNECTION: {
        id: 'TR_THP_CONFIRM_SECURE_CONNECTION',
        defaultMessage: 'Confirm secure connection',
    },
    TR_THP_SETTINGS_AUTO_CONNECT: {
        id: 'TR_THP_SETTINGS_AUTO_CONNECT',
        defaultMessage: 'Auto-connect',
    },
    TR_THP_SETTINGS_AUTO_CONNECT_DESCRIPTION: {
        id: 'TR_THP_SETTINGS_AUTO_CONNECT_DESCRIPTION',
        defaultMessage:
            "Trezor will connect automatically, so you don't need to approve each connection.",
    },
    TR_THP_AUTO_CONNECT_INFO_MODAL_HEADER: {
        id: 'TR_THP_AUTO_CONNECT_INFO_MODAL_HEADER',
        defaultMessage: 'Save time with auto-connect',
    },
    TR_THP_AUTO_CONNECT_INFO_MODAL_DESCRIPTION: {
        id: 'TR_THP_AUTO_CONNECT_INFO_MODAL_DESCRIPTION',
        defaultMessage:
            'Use this computer regularly with your Trezor? Let Trezor Suite connect automatically—no need to approve it each time.',
    },
    TR_THP_TURN_ON_AUTO_CONNECT: {
        id: 'TR_THP_TURN_ON_AUTO_CONNECT',
        defaultMessage: 'Turn on auto-connect',
    },
    TR_THP_TURN_ON_AUTO_CONNECT_NO_THANKS: {
        id: 'TR_THP_TURN_ON_AUTO_CONNECT_NO_THANKS',
        defaultMessage: 'Not now',
    },
    TR_SOUTH: {
        defaultMessage: 'South',
        id: 'TR_SOUTH',
    },
    TR_START_AGAIN: {
        defaultMessage: 'Start again',
        description: 'Button text',
        id: 'TR_START_AGAIN',
    },
    TR_START_BACKUP: {
        defaultMessage: 'Create wallet backup',
        id: 'TR_START_BACKUP',
    },
    TR_START_RECOVERY: {
        defaultMessage: 'Start recovery',
        description: 'Button.',
        id: 'TR_START_RECOVERY',
    },
    TR_START: {
        defaultMessage: 'Start',
        id: 'TR_START',
    },
    TR_SUITE_VERSION: {
        defaultMessage: 'Trezor Suite version',
        id: 'TR_SUITE_VERSION',
    },
    TR_SUITE_SYNC_GET_KEYS: {
        defaultMessage: 'Allow',
        id: 'TR_SUITE_SYNC_GET_KEYS',
    },
    TR_SUITE_SYNC_SYNCED: {
        defaultMessage: 'Synced',
        id: 'TR_SUITE_SYNC_SYNCED',
    },
    TR_SUITE_SYNC_NOT_SYNCED: {
        defaultMessage: 'Not synced',
        id: 'TR_SUITE_SYNC_NOT_SYNCED',
    },
    TR_SUITE_SYNC_LAST_SYNCED: {
        defaultMessage: 'Last synced {relativeTime}',
        id: 'TR_SUITE_SYNC_LAST_SYNCED',
    },
    TR_SUITE_SYNC_FIRMWARE_UPDATE: {
        defaultMessage: 'Update',
        id: 'TR_SUITE_SYNC_FIRMWARE_UPDATE',
    },
    TR_SUITE_SYNC_FIRMWARE_UPDATE_NEEDED_BANNER: {
        defaultMessage:
            'Firmware update required. Update firmware on your Trezor to use Suite Sync.',
        id: 'TR_SUITE_SYNC_FIRMWARE_UPDATE_NEEDED_BANNER',
    },
    TR_SUITE_SYNC_KEYS_NEEDED_BANNER: {
        defaultMessage:
            'Allow Suite Sync to view and edit your labels, wallet names, and account names.',
        id: 'TR_SUITE_SYNC_KEYS_NEEDED_BANNER',
    },
    TR_SUITE_SYNC_KEYS_NEEDED_CONNECT_DEVICE_BANNER: {
        defaultMessage:
            'Connect your Trezor and allow Suite Sync to view and edit your labels, wallet names, and account names.',
        id: 'TR_SUITE_SYNC_KEYS_NEEDED_CONNECT_DEVICE_BANNER',
    },
    TR_SUITE_SYNC_UNSUPPORTED_DEVICE_BANNER: {
        defaultMessage:
            "Your Trezor doesn't support Suite Sync. To view and manage your existing labels, switch to legacy labeling.",
        id: 'TR_SUITE_SYNC_UNSUPPORTED_DEVICE_BANNER',
    },
    TR_SUITE_SYNC_OUT_OF_QUOTA_BANNER_DESCRIPTION: {
        defaultMessage:
            'Suite Sync storage is full. New labels will be saved locally on this computer, but not synced to your other devices.',
        id: 'TR_SUITE_SYNC_OUT_OF_QUOTA_BANNER_DESCRIPTION',
    },
    TR_SUITE_SYNC_ERROR_QUOTA_MANAGER_COMMUNICATION_FAILED: {
        id: 'TR_SUITE_SYNC_ERROR_QUOTA_MANAGER_COMMUNICATION_FAILED',
        defaultMessage: 'Failed to communicate with storage quota manager.',
    },
    TR_TAKE_ME_BACK_TO_WALLET: {
        defaultMessage: 'Take me back to Suite',
        id: 'TR_TAKE_ME_BACK_TO_WALLET',
    },
    TR_TESTNET_COINS: {
        defaultMessage: 'Testnet',
        id: 'TR_TESTNET_COINS',
    },
    TR_TESTNET_COINS_LABEL: {
        defaultMessage: 'TEST NETWORK',
        id: 'TR_TESTNET_COINS_LABEL',
    },
    TR_UNSUPPORTED_COINS: {
        defaultMessage: 'Not supported on this device',
        id: 'TR_UNSUPPORTED_COINS',
    },
    TR_UNSUPPORTED_COINS_DESCRIPTION: {
        defaultMessage: 'These networks are supported on Trezor Safe devices and Trezor Model T.',
        id: 'TR_UNSUPPORTED_COINS_DESCRIPTION',
    },
    TR_THIS_HIDDEN_WALLET_IS_EMPTY_SOURCE: {
        defaultMessage:
            "This Passphrase wallet is empty. To make sure you're in the correct wallet, enter the passphrase on your Trezor.",
        id: 'TR_THIS_HIDDEN_WALLET_IS_EMPTY_SOURCE',
    },
    TR_ADDRESS_PHISHING_WARNING: {
        defaultMessage:
            'To prevent phishing attacks, verify the receive address on your Trezor. {claim}',
        id: 'TR_ADDRESS_PHISHING_WARNING',
    },
    TR_XPUB_PHISHING_WARNING: {
        defaultMessage:
            'To prevent phishing attacks, verify the public key on your Trezor. {claim}',
        id: 'TR_XPUB_PHISHING_WARNING',
    },
    TR_TOO_LONG: {
        id: 'TR_TOO_LONG',
        defaultMessage: 'Message is too long',
    },
    TR_ASCII_ONLY: {
        id: 'TR_ASCII_ONLY',
        defaultMessage: 'Only ASCII characters are allowed',
    },
    TR_TOTAL: {
        defaultMessage: 'Total',
        id: 'TR_TOTAL',
    },
    TR_TRANSACTION_DETAILS: {
        defaultMessage: 'Details',
        id: 'TR_TRANSACTION_DETAILS',
    },
    TR_TRANSACTION_NOT_FOUND: {
        defaultMessage: 'Transaction not found. Try again later.',
        id: 'TR_TRANSACTION_NOT_FOUND',
    },
    TR_TOKEN_ID_COLON: {
        defaultMessage: 'Token ID:',
        id: 'TR_TOKEN_ID_COLON',
    },
    TR_NO_TRANSPORT: {
        defaultMessage: 'Trezor Suite is having trouble connecting to your device.',
        description: '',
        id: 'TR_NO_TRANSPORT',
    },
    TR_NO_TRANSPORT_DESKTOP: {
        defaultMessage: "App can't communicate with device",
        description: 'similar to TR_NO_TRANSPORT but for desktop',
        id: 'TR_NO_TRANSPORT_DESKTOP',
    },
    TR_TRY_AGAIN: {
        defaultMessage: 'Try again',
        description: 'Try to run the process again',
        id: 'TR_TRY_AGAIN',
    },
    TR_TX_FEE: {
        defaultMessage: 'Fee',
        id: 'TR_TX_FEE',
    },
    TR_TX_FEE_COUNT: {
        defaultMessage:
            '{count, plural, =0 {Network fee} =1 {Network fee} other {{count}× Network fee}}',
        id: 'TR_TX_FEE_COUNT',
    },
    TR_TX_FEE_INCLUDING_RENT: {
        defaultMessage: 'Network fee (including rent)',
        id: 'TR_TX_FEE_INCLUDING_RENT',
    },
    TR_UNKNOWN_CONFIRMATION_TIME: {
        defaultMessage: 'unknown',
        id: 'TR_UNKNOWN_CONFIRMATION_TIME',
    },
    TR_UNKNOWN: {
        defaultMessage: 'Unknown',
        id: 'TR_UNKNOWN',
    },
    TR_TX_LABEL_RECEIVED: {
        id: 'TR_TX_LABEL_RECEIVED',
        defaultMessage: 'Received',
    },
    TR_TX_LABEL_RECEIVING: {
        id: 'TR_TX_LABEL_RECEIVING',
        defaultMessage: 'Receiving',
    },
    TR_TX_LABEL_SENT: {
        id: 'TR_TX_LABEL_SENT',
        defaultMessage: 'Sent',
    },
    TR_TX_LABEL_SENDING: {
        id: 'TR_TX_LABEL_SENDING',
        defaultMessage: 'Sending',
    },
    TR_TX_LABEL_SENT_TO_SELF: {
        id: 'TR_TX_LABEL_SENT_TO_SELF',
        defaultMessage: 'Sent to self',
    },
    TR_TX_LABEL_SENDING_TO_SELF: {
        id: 'TR_TX_LABEL_SENDING_TO_SELF',
        defaultMessage: 'Sending to self',
    },
    TR_TX_LABEL_CANCELLED: {
        id: 'TR_TX_LABEL_CANCELLED',
        defaultMessage: 'Cancelled transaction',
    },
    TR_TX_LABEL_CANCELLING: {
        id: 'TR_TX_LABEL_CANCELLING',
        defaultMessage: 'Cancelling transaction',
    },
    TR_TX_LABEL_SWAPPED: {
        id: 'TR_TX_LABEL_SWAPPED',
        defaultMessage: 'Swapped',
    },
    TR_TX_LABEL_SWAPPING: {
        id: 'TR_TX_LABEL_SWAPPING',
        defaultMessage: 'Swapping',
    },
    TR_TX_LABEL_WRAPPED: {
        id: 'TR_TX_LABEL_WRAPPED',
        defaultMessage: 'Wrapped',
    },
    TR_TX_LABEL_WRAPPING: {
        id: 'TR_TX_LABEL_WRAPPING',
        defaultMessage: 'Wrapping',
    },
    TR_TX_LABEL_UNWRAPPED: {
        id: 'TR_TX_LABEL_UNWRAPPED',
        defaultMessage: 'Unwrapped',
    },
    TR_TX_LABEL_UNWRAPPING: {
        id: 'TR_TX_LABEL_UNWRAPPING',
        defaultMessage: 'Unwrapping',
    },
    TR_TX_LABEL_STAKED: {
        id: 'TR_TX_LABEL_STAKED',
        defaultMessage: 'Staked',
    },
    TR_TX_LABEL_STAKING: {
        id: 'TR_TX_LABEL_STAKING',
        defaultMessage: 'Staking',
    },
    TR_TX_LABEL_UNSTAKED: {
        id: 'TR_TX_LABEL_UNSTAKED',
        defaultMessage: 'Unstaked',
    },
    TR_TX_LABEL_UNSTAKING: {
        id: 'TR_TX_LABEL_UNSTAKING',
        defaultMessage: 'Unstaking',
    },
    TR_TX_LABEL_CLAIMED: {
        id: 'TR_TX_LABEL_CLAIMED',
        defaultMessage: 'Claimed',
    },
    TR_TX_LABEL_CLAIMING: {
        id: 'TR_TX_LABEL_CLAIMING',
        defaultMessage: 'Claiming',
    },
    TR_TX_LABEL_DELEGATED_VOTE: {
        id: 'TR_TX_LABEL_DELEGATED_VOTE',
        defaultMessage: 'Delegated vote',
    },
    TR_TX_LABEL_DELEGATING_VOTE: {
        id: 'TR_TX_LABEL_DELEGATING_VOTE',
        defaultMessage: 'Delegating vote',
    },
    TR_TX_LABEL_APPROVED: {
        id: 'TR_TX_LABEL_APPROVED',
        defaultMessage: 'Approved',
    },
    TR_TX_LABEL_APPROVING: {
        id: 'TR_TX_LABEL_APPROVING',
        defaultMessage: 'Approving',
    },
    TR_TX_LABEL_REVOKED: {
        id: 'TR_TX_LABEL_REVOKED',
        defaultMessage: 'Revoked',
    },
    TR_TX_LABEL_REVOKING: {
        id: 'TR_TX_LABEL_REVOKING',
        defaultMessage: 'Revoking',
    },
    TR_TX_LABEL_CONTRACT_CALL: {
        id: 'TR_TX_LABEL_CONTRACT_CALL',
        defaultMessage: 'Contract call',
    },
    TR_TX_LABEL_DEPLOYED_CONTRACT: {
        id: 'TR_TX_LABEL_DEPLOYED_CONTRACT',
        defaultMessage: 'Deployed contract',
    },
    TR_TX_LABEL_DEPLOYING_CONTRACT: {
        id: 'TR_TX_LABEL_DEPLOYING_CONTRACT',
        defaultMessage: 'Deploying contract',
    },
    TR_TX_LABEL_COINJOIN: {
        id: 'TR_TX_LABEL_COINJOIN',
        defaultMessage: 'Coinjoin',
    },
    TR_TX_LABEL_UNKNOWN: {
        id: 'TR_TX_LABEL_UNKNOWN',
        defaultMessage: 'Unknown',
    },
    TR_TX_LABEL_UNKNOWN_PENDING: {
        id: 'TR_TX_LABEL_UNKNOWN_PENDING',
        defaultMessage: 'Pending',
    },
    TR_TX_LABEL_FAILED: {
        id: 'TR_TX_LABEL_FAILED',
        defaultMessage: 'Failed',
    },
    TR_TX_SUSPICIOUS: {
        id: 'TR_TX_SUSPICIOUS',
        defaultMessage: 'Suspicious',
    },
    TR_TX_VIA_PROTOCOL: {
        id: 'TR_TX_VIA_PROTOCOL',
        defaultMessage: 'via {protocol}',
    },
    TR_TX_TO_ACCOUNT: {
        id: 'TR_TX_TO_ACCOUNT',
        defaultMessage: 'to {account}',
    },
    TR_TX_FROM_ACCOUNT: {
        id: 'TR_TX_FROM_ACCOUNT',
        defaultMessage: 'from {account}',
    },
    TR_TX_STAKED_INSTANTLY: {
        id: 'TR_TX_STAKED_INSTANTLY',
        defaultMessage: 'staked instantly',
    },
    TR_TX_UNSTAKED_INSTANTLY: {
        id: 'TR_TX_UNSTAKED_INSTANTLY',
        defaultMessage: 'unstaked instantly',
    },
    TR_TX_STATUS_PENDING: {
        id: 'TR_TX_STATUS_PENDING',
        defaultMessage: 'Pending',
    },
    TR_TX_STATUS_FAILED: {
        id: 'TR_TX_STATUS_FAILED',
        defaultMessage: 'Failed',
    },
    TR_TX_BLOCK: {
        id: 'TR_TX_BLOCK',
        defaultMessage: 'Block',
    },
    TR_TX_LEDGER: {
        id: 'TR_TX_LEDGER',
        defaultMessage: 'Ledger',
    },
    TR_TX_METHOD: {
        id: 'TR_TX_METHOD',
        defaultMessage: 'Method',
    },
    TR_EXPLORER_BLOCK: {
        id: 'TR_EXPLORER_BLOCK',
        defaultMessage: 'Block',
    },
    TR_TX_CHANGE_TAG: {
        id: 'TR_TX_CHANGE_TAG',
        defaultMessage: 'Change',
    },
    TR_TX_CHANGE_OUTPUTS: {
        id: 'TR_TX_CHANGE_OUTPUTS',
        defaultMessage: 'Change',
    },
    TR_JOINT_TRANSACTION_TARGET: {
        defaultMessage: '{inMy} out of {in} inputs, {outMy} out of {out} outputs',
        id: 'TR_JOINT_TRANSACTION_TARGET',
    },
    TR_COINJOIN_TRANSACTION_BATCH: {
        defaultMessage: 'Coinjoin transactions',
        id: 'TR_COINJOIN_TRANSACTION_BATCH',
    },
    TR_UNKNOWN_ERROR_SEE_CONSOLE: {
        defaultMessage: 'Unknown error. See console logs for details.',
        id: 'TR_UNKNOWN_ERROR_SEE_CONSOLE',
    },
    TR_UNACQUIRED: {
        defaultMessage: 'Unrecognized device',
        description: 'Device status',
        id: 'TR_UNACQUIRED',
    },
    TR_VALUES: {
        defaultMessage: 'Balance',
        id: 'TR_VALUES',
    },
    TR_VERIFY: {
        defaultMessage: 'Verify',
        description: 'Verify button in Sign and Verify form',
        id: 'TR_VERIFY',
    },
    TR_VERIFIED: {
        defaultMessage: 'Verified',
        id: 'TR_VERIFIED',
    },
    TR_RESTARTING_TREZOR: {
        defaultMessage: 'Restarting your Trezor...',
        description: 'Info what is happening with users device.',
        id: 'TR_RESTARTING_TREZOR',
    },
    TR_WALLET_DUPLICATE_DESC: {
        defaultMessage: "The Passphrase wallet you're accessing has already been discovered.",
        id: 'TR_WALLET_DUPLICATE_DESC',
    },
    TR_WALLET_DUPLICATE_RETRY: {
        defaultMessage: 'Try a different passphrase',
        id: 'TR_WALLET_DUPLICATE_RETRY',
    },
    TR_WALLET_DUPLICATE_SWITCH: {
        defaultMessage: 'Continue',
        id: 'TR_WALLET_DUPLICATE_SWITCH',
    },
    TR_WALLET_DUPLICATE_TITLE: {
        defaultMessage: 'Passphrase already used',
        id: 'TR_WALLET_DUPLICATE_TITLE',
    },
    TR_ONBOARDING_WALLET_SETUP: {
        id: 'TR_ONBOARDING_WALLET_SETUP',
        defaultMessage: 'Set up your wallet',
    },
    TR_ONBOARDING_WALLET_SETUP_DESCRIPTION: {
        id: 'TR_ONBOARDING_WALLET_SETUP_DESCRIPTION',
        defaultMessage:
            'Your Trezor needs a cryptocurrency wallet on it before you can receive and send assets.',
    },
    TR_ONBOARDING_NEW_WALLET: {
        id: 'TR_ONBOARDING_NEW_WALLET',
        defaultMessage: 'New wallet',
    },
    TR_ONBOARDING_NEW_WALLET_DESCRIPTION: {
        id: 'TR_ONBOARDING_NEW_WALLET_DESCRIPTION',
        defaultMessage: 'You are new to Trezor, or you need an empty wallet.',
    },
    TR_ONBOARDING_EXISTING_WALLET: {
        id: 'TR_ONBOARDING_EXISTING_WALLET',
        defaultMessage: 'Existing wallet',
    },
    TR_ONBOARDING_EXISTING_WALLET_DESCRIPTION: {
        id: 'TR_ONBOARDING_EXISTING_WALLET_DESCRIPTION',
        defaultMessage: 'You already have a wallet backup and want to use it on this Trezor.',
    },
    TR_WEST: {
        defaultMessage: 'West',
        id: 'TR_WEST',
    },
    TR_FACTORY_RESET_DESCRIPTION: {
        defaultMessage:
            "A factory reset in bootloader mode erases all data on your Trezor, including your private keys, PIN, and firmware. Make sure you have your wallet backup first. Without it, you can't restore access to your funds.",
        id: 'TR_FACTORY_RESET_DESCRIPTION',
    },
    TR_WIPE_DEVICE_DESCRIPTION: {
        defaultMessage:
            'Permanently erase all data on your Trezor, including your private keys and PIN. You can only restore access to your funds with your wallet backup, so make sure you have it before you continue.',
        id: 'TR_WIPE_DEVICE_DESCRIPTION',
    },
    TR_WORDS: {
        defaultMessage: '{count} words',
        description: 'Number of words. For example: 12 words',
        id: 'TR_WORDS',
    },
    TR_RESERVE_INFO: {
        defaultMessage:
            '{networkName} addresses require a minimum balance of {minBalance} {displaySymbol} to activate and maintain the account.',
        id: 'TR_RESERVE_INFO',
    },
    TR_YOU_WERE_DISCONNECTED_DOT: {
        defaultMessage: "You're offline. Some features will be available when you reconnect.",
        id: 'TR_YOU_WERE_DISCONNECTED_DOT',
    },
    TR_YOUR_FIRMWARE_VERSION: {
        defaultMessage: 'Current firmware version  {version}',
        id: 'TR_YOUR_FIRMWARE_VERSION',
    },
    TR_YOUR_FIRMWARE_TYPE: {
        defaultMessage: 'Current firmware type  {version}',
        id: 'TR_YOUR_FIRMWARE_TYPE',
    },
    TR_SWITCH_TO_BITCOIN_ONLY: {
        defaultMessage: 'Switch to {bitcoinOnly}',
        id: 'TR_SWITCH_TO_BITCOIN_ONLY',
    },
    TR_SWITCH_TO_REGULAR: {
        defaultMessage: 'Switch to {regular}',
        id: 'TR_SWITCH_TO_REGULAR',
    },
    TR_YOUR_CURRENT_FIRMWARE_UNKNOWN: {
        defaultMessage:
            "It's not possible to detect the current firmware version when using the device in bootloader mode",
        id: 'TR_YOUR_CURRENT_FIRMWARE_UNKNOWN',
    },
    TR_YOUR_CURRENT_VERSION: {
        defaultMessage: 'Current version: {version}',
        id: 'TR_YOUR_CURRENT_VERSION',
    },
    TR_YOUR_NEW_VERSION: {
        defaultMessage: 'New version: {version}',
        id: 'TR_YOUR_NEW_VERSION',
    },
    TR_YOUR_NEW_VERSION_IS_DOWNLOADING: {
        defaultMessage: 'Downloading: {version}',
        id: 'TR_YOUR_NEW_VERSION_IS_DOWNLOADING',
    },
    TR_YOUR_NEW_VERSION_IS_READY: {
        defaultMessage: 'Ready to install: {version}',
        id: 'TR_YOUR_NEW_VERSION_IS_READY',
    },
    TR_YOUR_NEW_VERSION_REQUIRES_NEWER_OS: {
        defaultMessage: 'New version {version} requires a newer operating system',
        id: 'TR_YOUR_NEW_VERSION_REQUIRES_NEWER_OS',
    },
    TR_YOUR_TREZOR_IS_NOT_BACKED_UP: {
        defaultMessage: "Your Trezor isn't backed up.",
        id: 'TR_YOUR_TREZOR_IS_NOT_BACKED_UP',
    },
    TR_YOUR_WALLET_IS_READY_WHAT: {
        defaultMessage: 'Start using your wallet',
        id: 'TR_YOUR_WALLET_IS_READY_WHAT',
    },
    TR_DASHBOARD_EMPTY_WALLET_DESC: {
        defaultMessage: 'You can now add assets.',
        id: 'TR_DASHBOARD_EMPTY_WALLET_DESC',
    },
    TR_GAS_PRICE: {
        id: 'TR_GAS_PRICE',
        defaultMessage: 'Gas price',
    },
    TR_CURRENT_FEE_CUSTOM_FEES: {
        id: 'TR_CURRENT_FEE_CUSTOM_FEES',
        defaultMessage: 'Current fee:',
    },
    TR_CURRENT_BASE_FEE: {
        id: 'TR_CURRENT_BASE_FEE',
        defaultMessage: 'Current base fee:',
    },
    GAS_LIMIT_IS_NOT_SET: {
        id: 'GAS_LIMIT_IS_NOT_SET',
        defaultMessage: 'Set gas limit for this transaction',
    },
    TR_GAS_LIMIT: {
        id: 'TR_GAS_LIMIT',
        defaultMessage: 'Gas limit',
    },
    TR_GAS_LIMIT_AND_USAGE: {
        id: 'TR_GAS_LIMIT_AND_USAGE',
        defaultMessage: 'Gas limit & usage',
    },
    TR_NONCE: {
        id: 'TR_NONCE',
        defaultMessage: 'Nonce',
    },
    ETHEREUM_NONCE_IS_NOT_INTEGER: {
        id: 'ETHEREUM_NONCE_IS_NOT_INTEGER',
        defaultMessage: 'Nonce must be zero or a positive whole number',
    },
    ETHEREUM_NONCE_IS_TOO_LOW: {
        id: 'ETHEREUM_NONCE_IS_TOO_LOW',
        defaultMessage: 'Nonce must be 0 or greater',
    },
    ETHEREUM_NONCE_BELOW_CONFIRMED: {
        id: 'ETHEREUM_NONCE_BELOW_CONFIRMED',
        defaultMessage:
            'This nonce has already been confirmed on-chain. The network would reject the transaction as "nonce too low". The next available nonce is {nextNonce}.',
    },
    ETHEREUM_NONCE_GAP_WARNING: {
        id: 'ETHEREUM_NONCE_GAP_WARNING',
        defaultMessage:
            'This nonce is higher than the next expected nonce ({nextNonce}). The transaction will stay pending until every nonce before it is used.',
    },
    ETHEREUM_NONCE_REPLACEMENT_WARNING: {
        id: 'ETHEREUM_NONCE_REPLACEMENT_WARNING',
        defaultMessage:
            'This nonce replaces a pending transaction. Increase both the max fee and the max priority fee by at least 10%, otherwise the network will reject it as "replacement transaction underpriced".',
    },
    ETHEREUM_NONCE_APPLY_FEE_BUMP: {
        id: 'ETHEREUM_NONCE_APPLY_FEE_BUMP',
        defaultMessage: 'Apply recommended fee',
    },
    ETHEREUM_NONCE_REPLACES_PENDING: {
        id: 'ETHEREUM_NONCE_REPLACES_PENDING',
        defaultMessage: 'This transaction will replace the pending transaction with nonce {nonce}.',
    },
    TR_PIN_MISMATCH_HEADING: {
        id: 'TR_PIN_MISMATCH_HEADING',
        defaultMessage: "The PINs you have entered don't match",
    },
    TR_DEBUG_SETTINGS: {
        id: 'TR_DEBUG_SETTINGS',
        defaultMessage: 'Debug',
    },
    TR_DEBUG_ONLY: {
        id: 'TR_DEBUG_ONLY',
        defaultMessage: 'Debug only',
    },
    TR_CONNECTED_APPS: {
        id: 'TR_CONNECTED_APPS',
        defaultMessage: 'Connected apps',
    },
    TR_ACCOUNT_DETAILS_HEADER: {
        id: 'TR_ACCOUNT_DETAILS_HEADER',
        defaultMessage: 'Account details',
    },
    TR_ACCOUNT_DETAILS_TYPE_HEADER: {
        id: 'TR_ACCOUNT_DETAILS_TYPE_HEADER',
        defaultMessage: 'Account type',
    },
    TR_ACCOUNT_DETAILS_PATH_HEADER: {
        id: 'TR_ACCOUNT_DETAILS_PATH_HEADER',
        defaultMessage: 'Derivation path',
    },
    TR_ACCOUNT_DETAILS_PATH_DESC: {
        id: 'TR_ACCOUNT_DETAILS_PATH_DESC',
        defaultMessage:
            'The derivation path is a way to navigate and generate specific keys within the organized structure of an HD (Hierarchical Deterministic) wallet.',
    },
    TR_ACCOUNT_TYPE_BIP84_DESC: {
        id: 'TR_ACCOUNT_TYPE_BIP84_DESC',
        defaultMessage:
            'SegWit is the default address type in Trezor Suite. It reduces transaction size, boosts capacity, and enhances scalability while enabling smaller transaction fees, but may not work with some older services.',
    },
    TR_ACCOUNT_TYPE_BIP86_DESC: {
        id: 'TR_ACCOUNT_TYPE_BIP86_DESC',
        defaultMessage:
            'Taproot is a new address type that can enhance privacy and network efficiency. Note that some services may not support Taproot addresses.',
    },
    TR_ACCOUNT_TYPE_BIP49_DESC: {
        id: 'TR_ACCOUNT_TYPE_BIP49_DESC',
        defaultMessage:
            'Legacy SegWit is universally supported, more efficient than Legacy, and is compatible with both Legacy and SegWit.',
    },
    TR_ACCOUNT_TYPE_BIP44_DESC: {
        id: 'TR_ACCOUNT_TYPE_BIP44_DESC',
        defaultMessage:
            'Legacy uses simpler transaction formats but may result in higher transaction fees and lacks the efficiency and features found in newer address types.',
    },
    TR_ACCOUNT_TYPE_LEDGER_DESC: {
        id: 'TR_ACCOUNT_TYPE_LEDGER_DESC',
        defaultMessage:
            'Ledger accounts are compatible with Ledger Wallet derivation paths, enabling smooth migration from Ledger to Trezor.',
    },
    TR_ACCOUNT_TYPE_ROOT_DESC: {
        id: 'TR_ACCOUNT_TYPE_ROOT_DESC',
        defaultMessage:
            'Root accounts hold funds directly at the coin level of the derivation path, allowing accounts from compatible wallets to migrate smoothly to Trezor.',
    },
    TR_ACCOUNT_TYPE_LEGACY_DESC: {
        id: 'TR_ACCOUNT_TYPE_LEGACY_DESC',
        defaultMessage:
            'Legacy accounts are compatible with Ledger Legacy derivation paths, enabling smooth migration from Ledger to Trezor.',
    },
    TR_ACCOUNT_TYPE_NORMAL_EVM_DESC: {
        id: 'TR_ACCOUNT_TYPE_NORMAL_EVM_DESC',
        defaultMessage:
            'The current and most widely accepted method of generating and managing {value} addresses ensures interoperability, security, and support for all types of tokens.',
    },
    TR_ACCOUNT_TYPE_NORMAL_SOLANA_DESC: {
        id: 'TR_ACCOUNT_TYPE_NORMAL_SOLANA_DESC',
        defaultMessage:
            'The current and most widely accepted method of generating and managing Solana addresses ensures interoperability, security, and support for SOL and SPL tokens.',
    },
    TR_ACCOUNT_TYPE_NORMAL_CARDANO_DESC: {
        id: 'TR_ACCOUNT_TYPE_NORMAL_CARDANO_DESC',
        defaultMessage:
            'Cardano addresses have introduced a new type of wallet that can support stake delegation and earning rewards.',
    },
    TR_ACCOUNT_TYPE_CARDANO_LEGACY_DESC: {
        id: 'TR_ACCOUNT_TYPE_CARDANO_LEGACY_DESC',
        defaultMessage:
            'Legacy Cardano accounts are no longer supported. Use a default account to manage your funds.',
    },
    TR_ACCOUNT_TYPE_CARDANO_LEGACY_BANNER: {
        id: 'TR_ACCOUNT_TYPE_CARDANO_LEGACY_BANNER',
        defaultMessage:
            "Legacy Cardano account detected—migrate to a default account, as legacy accounts won't be automatically discovered in future.",
    },
    TR_ACCOUNT_TYPE_XRP_DESC: {
        id: 'TR_ACCOUNT_TYPE_XRP_DESC',
        defaultMessage:
            'XRP is a digital currency that enables fast, low-cost cross-border payments without relying on traditional mining, using a consensus ledger for quick transaction confirmations.',
    },
    TR_ACCOUNT_TYPE_STELLAR_DESC: {
        id: 'TR_ACCOUNT_TYPE_STELLAR_DESC',
        defaultMessage:
            "Stellar is a decentralized, public blockchain that gives developers the tools to create experiences that are more like cash than crypto. The network is faster, cheaper, and far more energy-efficient than most blockchain-based systems. It's designed so Stellar's ecosystem can make a real-world, lasting impact.",
    },
    TR_ACCOUNT_DETAILS_XPUB_HEADER: {
        id: 'TR_ACCOUNT_DETAILS_XPUB_HEADER',
        defaultMessage: 'Public key (XPUB)',
    },
    TR_ACCOUNT_DETAILS_NONCE_HEADER: {
        id: 'TR_ACCOUNT_DETAILS_NONCE_HEADER',
        defaultMessage: 'Nonce',
    },
    TR_ACCOUNT_DETAILS_NONCE_DESC: {
        id: 'TR_ACCOUNT_DETAILS_NONCE_DESC',
        defaultMessage:
            'The nonce is the number of confirmed transactions sent from this account. The next transaction will use the next available nonce.',
    },
    TR_ACCOUNT_DETAILS_NONCE_CONFIRMED: {
        id: 'TR_ACCOUNT_DETAILS_NONCE_CONFIRMED',
        defaultMessage: 'Confirmed',
    },
    TR_ACCOUNT_DETAILS_NONCE_NEXT: {
        id: 'TR_ACCOUNT_DETAILS_NONCE_NEXT',
        defaultMessage: 'Next',
    },
    TR_ACCOUNT_DETAILS_EXPORT_LABELS_BUTTON: {
        id: 'TR_ACCOUNT_DETAILS_EXPORT_LABELS_BUTTON',
        defaultMessage: 'Export',
    },
    TR_ACCOUNT_DETAILS_IMPORT_LABELS_BUTTON: {
        id: 'TR_ACCOUNT_DETAILS_IMPORT_LABELS_BUTTON',
        defaultMessage: 'Import',
    },
    TR_BIP_329_HEADER: {
        id: 'TR_BIP_329_HEADER',
        defaultMessage: 'Transaction labels',
    },
    TR_BIP_329_DESCRIPTION: {
        id: 'TR_BIP_329_DESCRIPTION',
        defaultMessage:
            'Import or export transaction labels for this account. Compatible with other wallet applications that support the BIP-329 format.',
    },
    TR_BIP_329_LABELS_IMPORTED: {
        id: 'TR_BIP_329_LABELS_IMPORTED',
        defaultMessage: 'BIP 329 labels imported successfully.',
    },
    TR_ACCOUNT_DETAILS_XPUB: {
        id: 'TR_ACCOUNT_DETAILS_XPUB',
        defaultMessage:
            'Handle your account public key (XPUB) carefully. When exposed, a third party will be able to see your entire transaction history.',
    },
    TR_ACCOUNT_DETAILS_XPUB_BUTTON: {
        id: 'TR_ACCOUNT_DETAILS_XPUB_BUTTON',
        defaultMessage: 'Show public key',
    },
    TR_ACCOUNT_TYPE_NO_CAPABILITY: {
        id: 'TR_ACCOUNT_TYPE_NO_CAPABILITY',
        defaultMessage: 'Not supported.',
    },
    TR_ACCOUNT_TYPE_NO_SUPPORT: {
        id: 'TR_ACCOUNT_TYPE_NO_SUPPORT',
        defaultMessage: 'This account type is not supported on this Trezor model.',
    },
    TR_ACCOUNT_TYPE_UPDATE_REQUIRED: {
        id: 'TR_ACCOUNT_TYPE_UPDATE_REQUIRED',
        defaultMessage: 'Update device firmware to enable this account type.',
    },
    TR_ACCOUNT_TYPE_BIP86_NAME: {
        id: 'TR_ACCOUNT_TYPE_BIP86_NAME',
        defaultMessage: 'Taproot',
    },
    TR_ACCOUNT_TYPE_BIP84_NAME: {
        id: 'TR_ACCOUNT_TYPE_BIP84_NAME',
        defaultMessage: 'SegWit',
    },
    TR_ACCOUNT_TYPE_BIP49_NAME: {
        id: 'TR_ACCOUNT_TYPE_BIP49_NAME',
        defaultMessage: 'Legacy SegWit',
    },
    TR_ACCOUNT_TYPE_BIP44_NAME: {
        id: 'TR_ACCOUNT_TYPE_BIP44_NAME',
        defaultMessage: 'Legacy',
    },
    TR_ACCOUNT_TYPE_BIP84_TECH: {
        id: 'TR_ACCOUNT_TYPE_BIP84_TECH',
        defaultMessage: 'BIP84, P2WPKH, Bech32',
    },
    TR_ACCOUNT_TYPE_BIP86_TECH: {
        id: 'TR_ACCOUNT_TYPE_BIP86_TECH',
        defaultMessage: 'BIP86, P2TR, Bech32m',
    },
    TR_ACCOUNT_TYPE_BIP49_TECH: {
        id: 'TR_ACCOUNT_TYPE_BIP49_TECH',
        defaultMessage: 'BIP49, P2SH-P2WPKH, Base58',
    },
    TR_ACCOUNT_TYPE_BIP44_TECH: {
        id: 'TR_ACCOUNT_TYPE_BIP44_TECH',
        defaultMessage: 'BIP44, P2PKH, Base58',
    },
    TR_ACCOUNT_TYPE_SOLANA_BIP44_CHANGE_NAME: {
        id: 'TR_ACCOUNT_TYPE_SOLANA_BIP44_CHANGE_NAME',
        defaultMessage: 'Bip44Change',
        dynamic: true,
    },
    TR_ACCOUNT_TYPE_SOLANA_BIP44_CHANGE_TECH: {
        id: 'TR_ACCOUNT_TYPE_SOLANA_BIP44_CHANGE_TECH',
        defaultMessage: 'BIP44, Base58',
        dynamic: true,
    },
    TR_ACCOUNT_TYPE_PRIVACY_NAME: {
        id: 'TR_ACCOUNT_TYPE_PRIVACY_NAME',
        defaultMessage: 'Privacy',
    },
    TR_ACCOUNT_TYPE_SLIP25_TECH: {
        id: 'TR_ACCOUNT_TYPE_SLIP25_TECH',
        defaultMessage: 'SLIP25, P2TR, Bech32m',
    },
    TR_ACCOUNT_TYPE_SLIP25_DESC: {
        id: 'TR_ACCOUNT_TYPE_SLIP25_DESC',
        defaultMessage:
            "On June 1st, 2024, the coinjoin feature was deactivated. Your coinjoin account and funds remain accessible, but you won't be able to initiate new coinjoin rounds.",
    },
    TOAST_QR_INCORRECT_ADDRESS: {
        id: 'TOAST_QR_INCORRECT_ADDRESS',
        defaultMessage: 'QR code contains invalid address for this account',
    },
    TOAST_QR_INCORRECT_COIN_SCHEME_PROTOCOL: {
        id: 'TOAST_QR_INCORRECT_COIN_SCHEME_PROTOCOL',
        defaultMessage: 'QR code is defined for {coin} account',
    },
    TOAST_QR_UNKNOWN_SCHEME_PROTOCOL: {
        id: 'TOAST_QR_UNKNOWN_SCHEME_PROTOCOL',
        defaultMessage:
            'Unknown protocol scheme: "{scheme}". Try again or enter the address manually.',
    },
    SUITE_SYNC_KEY_RETRIEVAL_FAILED: {
        id: 'SUITE_SYNC_KEY_RETRIEVAL_FAILED',
        defaultMessage: 'Suite Sync key retrieval failed. Reconnect your Trezor and try again.',
    },
    TOAST_COIN_SCHEME_PROTOCOL: {
        id: 'TOAST_COIN_SCHEME_PROTOCOL',
        description: 'Required for current notifications. Do not change.',
        defaultMessage: '{header}{body}',
    },
    TOAST_COIN_SCHEME_PROTOCOL_HEADER: {
        id: 'TOAST_COIN_SCHEME_PROTOCOL_HEADER',
        defaultMessage: 'Go to an account to send',
    },
    TOAST_COIN_SCHEME_PROTOCOL_AMOUNT: {
        id: 'TOAST_COIN_SCHEME_PROTOCOL_AMOUNT',
        defaultMessage: 'Amount:',
    },
    TOAST_ACQUIRE_ERROR: {
        id: 'TOAST_ACQUIRE_ERROR',
        defaultMessage: 'Acquire error {error}',
    },
    TOAST_PASSPHRASE_MISMATCH_ERROR: {
        id: 'TOAST_PASSPHRASE_MISMATCH_ERROR',
        description:
            'Shown as {error} in error toasts when the passphrase does not match the opened wallet.',
        defaultMessage: "Passphrase doesn't match this wallet",
    },
    TOAST_DISCOVERY_ERROR: {
        id: 'TOAST_DISCOVERY_ERROR',
        defaultMessage: 'Account discovery error: {error}',
    },
    TOAST_ACCOUNT_ADDED: {
        id: 'TOAST_ACCOUNT_ADDED',
        defaultMessage: 'New {networkName} account added',
    },
    TOAST_ACCOUNTS_DISCOVERED: {
        id: 'TOAST_ACCOUNTS_DISCOVERED',
        defaultMessage:
            "We've found {count, plural, one {# account} other {# accounts}} on {networkName}",
    },
    TOAST_BACKUP_FAILED: {
        id: 'TOAST_BACKUP_FAILED',
        defaultMessage: 'Wallet backup failed',
    },
    TOAST_BACKUP_SUCCESS: {
        id: 'TOAST_BACKUP_SUCCESS',
        defaultMessage: 'Wallet backup successful',
    },
    TOAST_SETTINGS_APPLIED: {
        id: 'TOAST_SETTINGS_APPLIED',
        defaultMessage: 'Settings changed successfully',
    },
    TOAST_PIN_CHANGED: {
        id: 'TOAST_PIN_CHANGED',
        defaultMessage: 'PIN changed successfully',
    },
    TOAST_WIPE_CODE_CHANGED: {
        id: 'TOAST_WIPE_CODE_CHANGED',
        defaultMessage: 'Wipe code changed successfully',
    },
    TOAST_WIPE_CODE_REMOVED: {
        id: 'TOAST_WIPE_CODE_REMOVED',
        defaultMessage: 'Wipe code removed successfully',
    },
    TOAST_DEVICE_WIPED: {
        id: 'TOAST_DEVICE_WIPED',
        defaultMessage: 'Trezor wiped successfully',
    },
    TOAST_COPY_TO_CLIPBOARD: {
        id: 'TOAST_COPY_TO_CLIPBOARD',
        defaultMessage: 'Copied',
    },
    TOAST_TX_COMPOSED: {
        id: 'TOAST_TX_COMPOSED',
        defaultMessage: '{content}',
    },
    TOAST_TX_REVOKED: {
        id: 'TOAST_TX_REVOKED',
        defaultMessage: 'Revoke approval transaction has been broadcast',
    },
    TOAST_TX_APPROVED: {
        id: 'TOAST_TX_APPROVED',
        defaultMessage: 'Approval transaction has been broadcast',
    },
    TOAST_TX_SENT: {
        id: 'TOAST_TX_SENT',
        defaultMessage: 'Sent from {account}',
    },
    TOAST_TX_EXCHANGE_BROADCASTED: {
        id: 'TOAST_TX_EXCHANGE_BROADCASTED',
        defaultMessage:
            'Swap transaction from {sendAccount} to {receiveAccount} has been broadcast',
    },
    TOAST_TX_WRAP_BROADCASTED: {
        id: 'TOAST_TX_WRAP_BROADCASTED',
        defaultMessage: 'Wrap transaction has been broadcast',
    },
    TOAST_TX_UNWRAP_BROADCASTED: {
        id: 'TOAST_TX_UNWRAP_BROADCASTED',
        defaultMessage: 'Unwrap transaction has been broadcast',
    },
    TOAST_TX_RECEIVED: {
        id: 'TOAST_TX_RECEIVED',
        defaultMessage: 'Received to {account}',
    },
    TOAST_TX_CONFIRMED: {
        id: 'TOAST_TX_CONFIRMED',
        defaultMessage: 'Transaction in {account} confirmed',
    },
    TOAST_TX_BUTTON: {
        id: 'TOAST_TX_BUTTON',
        defaultMessage: 'View details',
    },
    TOAST_BROADCAST_TX_ERROR: {
        id: 'TOAST_BROADCAST_TX_ERROR',
        defaultMessage: 'Send transaction failed: {error}',
    },
    TOAST_SIGN_TX_ERROR: {
        id: 'TOAST_SIGN_TX_ERROR',
        defaultMessage: 'Transaction signing error: {error}',
    },
    TOAST_VERIFY_ADDRESS_ERROR: {
        id: 'TOAST_VERIFY_ADDRESS_ERROR',
        defaultMessage: 'Address verification error: {error}',
    },
    TOAST_VERIFY_XPUB_ERROR: {
        id: 'TOAST_VERIFY_XPUB_ERROR',
        defaultMessage: 'Public key verification error: {error}',
    },
    TOAST_SIGN_MESSAGE_SUCCESS: {
        id: 'TOAST_SIGN_MESSAGE_SUCCESS',
        defaultMessage: 'Message signing successful',
    },
    TOAST_SIGN_MESSAGE_ERROR: {
        id: 'TOAST_SIGN_MESSAGE_ERROR',
        defaultMessage: 'Message signing error: {error}',
    },
    TOAST_VERIFY_MESSAGE_SUCCESS: {
        id: 'TOAST_VERIFY_MESSAGE_SUCCESS',
        defaultMessage: 'Message verification successful',
    },
    TOAST_VERIFY_MESSAGE_ERROR: {
        id: 'TOAST_VERIFY_MESSAGE_ERROR',
        defaultMessage: 'Message verification error: {error}',
    },
    TOAST_AUTO_EJECT_SETTINGS: {
        id: 'TOAST_AUTO_EJECT_SETTINGS',
        defaultMessage: 'Wallet balances remain visible',
    },
    TOAST_AUTO_UPDATER_ERROR: {
        id: 'TOAST_AUTO_UPDATER_ERROR',
        defaultMessage: 'Update error ({state})',
    },
    TOAST_AUTO_UPDATER_NO_NEW: {
        id: 'TOAST_AUTO_UPDATER_NO_NEW',
        defaultMessage: 'No updates available',
    },
    TOAST_AUTO_UPDATER_NEW_VERSION_FIRST_RUN: {
        id: 'TOAST_AUTO_UPDATER_NEW_VERSION_FIRST_RUN',
        defaultMessage: 'New version ({version}) installed successfully',
    },
    TOAST_AUTO_UPDATER_OS_NOT_SUPPORTED: {
        id: 'TOAST_AUTO_UPDATER_OS_NOT_SUPPORTED',
        defaultMessage: 'New version ({version}) requires a newer operating system',
    },
    TOAST_GENERIC_ERROR: {
        id: 'TOAST_GENERIC_ERROR',
        defaultMessage: 'Error: {error}',
    },
    REFRESH: {
        id: 'REFRESH',
        defaultMessage: 'Refresh',
    },
    NOTIFICATIONS_EMPTY_TITLE: {
        id: 'NOTIFICATIONS_EMPTY_TITLE',
        defaultMessage: 'No notifications',
    },
    NOTIFICATIONS_EMPTY_ACTIVITY_TITLE: {
        id: 'NOTIFICATIONS_EMPTY_ACTIVITY_TITLE',
        defaultMessage: 'No system activity',
    },
    NOTIFICATIONS_EMPTY_ACTIVITY_DESC: {
        id: 'NOTIFICATIONS_EMPTY_ACTIVITY_DESC',
        defaultMessage: 'See all system activity here, including device and app events.',
    },
    NOTIFICATIONS_EMPTY_DESC: {
        id: 'NOTIFICATIONS_EMPTY_DESC',
        defaultMessage: "You'll see all important notifications here.",
    },
    NOTIFICATIONS_SEEN_TITLE: {
        id: 'NOTIFICATIONS_SEEN_TITLE',
        defaultMessage: 'All read',
    },
    NOTIFICATIONS_SYSTEM_TITLE: {
        id: 'NOTIFICATIONS_SYSTEM_TITLE',
        defaultMessage: 'System',
    },
    NOTIFICATIONS_IMPORTANT_TITLE: {
        id: 'NOTIFICATIONS_IMPORTANT_TITLE',
        defaultMessage: 'Notifications',
    },
    NOTIFICATIONS_UNSEEN_TITLE: {
        id: 'NOTIFICATIONS_UNSEEN_TITLE',
        defaultMessage: '{count} Unread',
    },
    LABELING_ACCOUNT: {
        id: 'LABELING_ACCOUNT',
        defaultMessage: '{networkName} #{index}',
    },
    TR_LAST_UPDATE: {
        id: 'TR_LAST_UPDATE',
        defaultMessage: 'Price updated {value}',
    },
    TR_UPDATE_AVAILABLE: {
        id: 'TR_UPDATE_AVAILABLE',
        defaultMessage: 'Update available',
    },
    TR_UP_TO_DATE: {
        defaultMessage: 'Up to date',
        id: 'TR_UP_TO_DATE',
    },
    TR_INSTALL_LATEST_FW: {
        defaultMessage: 'Install latest',
        id: 'TR_INSTALL_LATEST_FW',
    },
    TR_QUICK_ACTION_TOOLTIP_TREZOR_SUITE: {
        id: 'TR_QUICK_ACTION_TOOLTIP_TREZOR_SUITE',
        defaultMessage: 'Trezor Suite',
    },
    TR_QUICK_ACTION_TOOLTIP_TREZOR_DEVICE: {
        id: 'TR_QUICK_ACTION_TOOLTIP_TREZOR_DEVICE',
        defaultMessage: 'Trezor',
    },
    TR_QUICK_ACTION_TOOLTIP_UP_TO_DATE: {
        id: 'TR_QUICK_ACTION_TOOLTIP_UP_TO_DATE',
        defaultMessage: 'Up to date ({currentVersion})',
    },
    TR_QUICK_ACTION_TOOLTIP_UPDATE_AVAILABLE: {
        id: 'TR_QUICK_ACTION_TOOLTIP_UPDATE_AVAILABLE',
        defaultMessage: 'Update available ({newVersion})',
    },
    TR_QUICK_ACTION_TOOLTIP_DEVICE_DISCONNECTED: {
        id: 'TR_QUICK_ACTION_TOOLTIP_DEVICE_DISCONNECTED',
        defaultMessage: 'Trezor disconnected',
    },
    TR_QUICK_ACTION_TOOLTIP_RESTART_TO_UPDATE: {
        id: 'TR_QUICK_ACTION_TOOLTIP_RESTART_TO_UPDATE',
        defaultMessage: 'Restart to update',
    },
    TR_QUICK_ACTION_TOOLTIP_OS_NOT_SUPPORTED: {
        id: 'TR_QUICK_ACTION_TOOLTIP_OS_NOT_SUPPORTED',
        defaultMessage: 'Update requires a newer OS ({newVersion})',
    },
    TR_QUICK_ACTION_UPDATE_POPOVER_APP_UPDATE_AVAILABLE: {
        id: 'TR_QUICK_ACTION_UPDATE_POPOVER_APP_UPDATE_AVAILABLE',
        defaultMessage: 'Trezor Suite update available',
    },
    TR_QUICK_ACTION_UPDATE_POPOVER_APP_HAS_BEEN_UPDATED: {
        id: 'TR_QUICK_ACTION_UPDATE_POPOVER_APP_HAS_BEEN_UPDATED',
        defaultMessage: 'Trezor Suite has been updated',
    },
    TR_QUICK_ACTION_UPDATE_POPOVER_APP_DOWNLOADED: {
        id: 'TR_QUICK_ACTION_UPDATE_POPOVER_APP_DOWNLOADED',
        defaultMessage: 'Trezor Suite downloaded a new update.',
    },
    TR_QUICK_ACTION_UPDATE_POPOVER_TREZOR_UPDATE_AVAILABLE: {
        id: 'TR_QUICK_ACTION_UPDATE_POPOVER_TREZOR_UPDATE_AVAILABLE',
        defaultMessage: 'New firmware is available',
    },
    TR_QUICK_ACTION_UPDATE_POPOVER_CLICK_TO_START_UPDATE: {
        id: 'TR_QUICK_ACTION_UPDATE_POPOVER_CLICK_TO_START_UPDATE',
        defaultMessage: 'Update now',
    },
    TR_QUICK_ACTION_UPDATE_POPOVER_CLICK_TO_RESTART_AND_UPDATE: {
        id: 'TR_QUICK_ACTION_UPDATE_POPOVER_CLICK_TO_RESTART_AND_UPDATE',
        defaultMessage: 'Restart & update',
    },
    TR_QUICK_ACTION_DEBUG_EAP_EXPERIMENTAL_ENABLED: {
        id: 'TR_QUICK_ACTION_DEBUG_EAP_EXPERIMENTAL_ENABLED',
        defaultMessage: 'Enabled',
    },
    TR_TOR_ENABLED: {
        id: 'TR_TOR_ENABLED',
        defaultMessage: 'Enabled',
    },
    TR_TOR_DISABLED: {
        id: 'TR_TOR_DISABLED',
        defaultMessage: 'Disabled',
    },
    TR_TOR_DISABLING: {
        id: 'TR_TOR_DISABLING',
        defaultMessage: 'Disabling',
    },
    TR_TOR_ENABLING: {
        id: 'TR_TOR_ENABLING',
        defaultMessage: 'Enabling...',
    },
    TR_TOR_ERROR: {
        id: 'TR_TOR_ERROR',
        defaultMessage: 'Error',
    },
    TR_TOR_SLOW: {
        id: 'TR_TOR_SLOW',
        defaultMessage: 'Running slow',
    },
    TR_TOR_TITLE: {
        id: 'TR_TOR_TITLE',
        defaultMessage: 'Tor',
    },
    TR_TOR_ENABLE: {
        id: 'TR_TOR_ENABLE',
        defaultMessage: 'Enable Tor',
    },
    TR_TOR_KEEP_RUNNING: {
        id: 'TR_TOR_KEEP_RUNNING',
        defaultMessage: 'Keep running Tor',
    },
    TR_TOR_STOP: {
        id: 'TR_TOR_STOP',
        defaultMessage: 'Stop Tor',
    },
    TR_TOR_DISABLE: {
        id: 'TR_TOR_DISABLE',
        defaultMessage: 'Disable Tor',
    },
    TR_TOR_DISABLE_ONIONS_ONLY: {
        id: 'TR_TOR_DISABLE_ONIONS_ONLY',
        defaultMessage: 'Missing non-onion custom backend',
    },
    TR_TOR_DISABLE_ONIONS_ONLY_TITLE: {
        id: 'TR_TOR_DISABLE_ONIONS_ONLY_TITLE',
        defaultMessage:
            'Disabling Tor will reset all onion backends to the default Trezor servers.',
    },
    TR_TOR_DISABLE_ONIONS_ONLY_DESCRIPTION: {
        id: 'TR_TOR_DISABLE_ONIONS_ONLY_DESCRIPTION',
        defaultMessage: 'Add non-onion custom backend addresses to prevent this behavior.',
    },
    TR_TOR_ENABLE_AND_CONFIRM: {
        id: 'TR_TOR_ENABLE_AND_CONFIRM',
        defaultMessage: 'Enable Tor and confirm',
    },
    TR_TOR_DESCRIPTION: {
        id: 'TR_TOR_DESCRIPTION',
        defaultMessage:
            "Route all of Trezor Suite's traffic through the Tor network, increasing your privacy and security. It may take some time for Tor to load and establish a connection.",
    },
    TR_TOR_REMOVE_ONION_AND_DISABLE: {
        id: 'TR_TOR_REMOVE_ONION_AND_DISABLE',
        defaultMessage: 'Disable Tor and switch to default backends',
    },
    TR_TOR_DISABLE_ONIONS_ONLY_NO_MORE_TITLE: {
        id: 'TR_TOR_DISABLE_ONIONS_ONLY_NO_MORE_TITLE',
        defaultMessage: 'Custom backends now support both onion and non-onion addresses.',
    },
    TR_TOR_DISABLE_ONIONS_ONLY_NO_MORE_DESCRIPTION: {
        id: 'TR_TOR_DISABLE_ONIONS_ONLY_NO_MORE_DESCRIPTION',
        defaultMessage: 'You can safely disable Tor now.',
    },
    TR_UNAVAILABLE_COINJOIN_TOR_DISABLE_TOOLTIP: {
        id: 'TR_UNAVAILABLE_COINJOIN_TOR_DISABLE_TOOLTIP',
        defaultMessage: 'Unavailable. Tor is disabled.',
    },
    TR_UNAVAILABLE_COINJOIN_DEVICE_DISCONNECTED: {
        id: 'TR_UNAVAILABLE_COINJOIN_DEVICE_DISCONNECTED',
        defaultMessage: 'Unavailable. Associated device is disconnected.',
    },
    TR_UNAVAILABLE_COINJOIN_ACCOUNT_OUT_OF_SYNC: {
        id: 'TR_UNAVAILABLE_COINJOIN_ACCOUNT_OUT_OF_SYNC',
        defaultMessage: 'Unavailable. Account sync in progress.',
    },
    TR_UNAVAILABLE_COINJOIN_NO_INTERNET: {
        id: 'TR_UNAVAILABLE_COINJOIN_NO_INTERNET',
        defaultMessage: 'Unavailable. No internet connection.',
    },
    TR_UNAVAILABLE_COINJOIN_COORDINATOR: {
        id: 'TR_UNAVAILABLE_COINJOIN_COORDINATOR',
        defaultMessage: 'Coordinator is unavailable.',
    },
    TR_UNAVAILABLE_COINJOIN_AMOUNTS_TOO_SMALL: {
        id: 'TR_UNAVAILABLE_COINJOIN_AMOUNTS_TOO_SMALL',
        defaultMessage: 'Amounts are too small for coinjoin.',
    },
    TR_UNAVAILABLE_COINJOIN_NO_ANONYMITY_SET: {
        id: 'TR_UNAVAILABLE_COINJOIN_NO_ANONYMITY_SET',
        defaultMessage: "Coinjoin can't be initiated without setting the coin privacy levels.",
    },
    TR_ONION_BACKEND_TOR_NEEDED: {
        id: 'TR_ONION_BACKEND_TOR_NEEDED',
        defaultMessage:
            'This backend uses an onion address. To connect to it, you need access to the Tor network.',
    },
    TR_ONION_LINKS_TITLE: {
        id: 'TR_ONION_LINKS_TITLE',
        defaultMessage: 'Open trezor.io links as .onion links',
    },
    TR_ONION_LINKS_DESCRIPTION: {
        id: 'TR_ONION_LINKS_DESCRIPTION',
        defaultMessage:
            'With this setting enabled, all trezor.io links will be opened as .onion links.',
    },
    TR_TOR_REQUEST_ENABLE_FOR_COIN_JOIN_TITLE: {
        id: 'TR_TOR_REQUEST_ENABLE_FOR_COIN_JOIN_TITLE',
        defaultMessage: '<b>Tor</b> must be enabled to remain private when running coinjoin.',
    },
    TR_TOR_KEEP_RUNNING_FOR_COIN_JOIN_SUBTITLE: {
        id: 'TR_TOR_KEEP_RUNNING_FOR_COIN_JOIN_SUBTITLE',
        defaultMessage:
            'Select "Keep running Tor" to continue or "Stop Tor" to quit the coinjoin process.',
    },
    TR_TRANSACTIONS_NOT_AVAILABLE: {
        id: 'TR_TRANSACTIONS_NOT_AVAILABLE',
        defaultMessage: 'Transaction history not available',
    },
    TR_N_TRANSACTIONS: {
        id: 'TR_N_TRANSACTIONS',
        defaultMessage: '{value} {value, plural, one {transaction} other {transactions}}',
    },
    EVENT_DEVICE_CONNECT: {
        id: 'EVENT_DEVICE_CONNECT',
        defaultMessage: 'Device {label} connected',
    },
    EVENT_DEVICE_CONNECT_UNACQUIRED: {
        id: 'EVENT_DEVICE_CONNECT_UNACQUIRED',
        defaultMessage: '{label} connected',
    },
    EVENT_WALLET_CREATED: {
        id: 'EVENT_WALLET_CREATED',
        defaultMessage: 'Wallet added successfully',
    },
    TR_WIPE_DEVICE_MODAL_PROCEED_WITH_CAUTION: {
        id: 'TR_WIPE_DEVICE_MODAL_PROCEED_WITH_CAUTION',
        defaultMessage: 'This will erase all data on your Trezor. Proceed with caution.',
    },
    TR_WIPE_DEVICE_ERASE_ALL_DATA: {
        id: 'TR_WIPE_DEVICE_ERASE_ALL_DATA',
        defaultMessage: 'Erase all data',
    },
    TR_WIPE_DEVICE_ERASE_ALL_DATA_DESCRIPTION: {
        id: 'TR_WIPE_DEVICE_ERASE_ALL_DATA_DESCRIPTION',
        defaultMessage: "All data on your Trezor will be erased. This action can't be undone.",
    },
    TR_WIPE_DEVICE_WALLET_BACKUP: {
        id: 'TR_WIPE_DEVICE_WALLET_BACKUP',
        defaultMessage: 'Wallet backup',
    },
    TR_WIPE_DEVICE_WALLET_BACKUP_DESCRIPTION: {
        id: 'TR_WIPE_DEVICE_WALLET_BACKUP_DESCRIPTION',
        defaultMessage:
            "Make sure you have your wallet backup. You won't be able to recover access to your assets without it.",
    },
    TR_WIPE_DEVICE_SUCCESS_HEADING: {
        id: 'TR_WIPE_DEVICE_SUCCESS_HEADING',
        defaultMessage: 'Trezor wiped successfully',
    },
    TR_BACK_TO_DASHBOARD: {
        id: 'TR_BACK_TO_DASHBOARD',
        defaultMessage: 'Back to Dashboard',
    },
    TR_SAVE: {
        id: 'TR_SAVE',
        defaultMessage: 'Save',
    },
    TR_CANCEL: {
        id: 'TR_CANCEL',
        defaultMessage: 'Cancel',
    },
    TR_CANCELLED: {
        id: 'TR_CANCELLED',
        defaultMessage: 'Canceled',
    },
    TR_ADVANCED_RECOVERY_TEXT: {
        id: 'TR_ADVANCED_RECOVERY_TEXT',
        defaultMessage:
            "Spell each word of your wallet backup using the keypad below, according to where the letters are located on your Trezor's screen.",
    },
    TR_ADVANCED_RECOVERY_NOT_SURE: {
        id: 'TR_ADVANCED_RECOVERY_NOT_SURE',
        defaultMessage: 'Not sure how the advanced method works?',
    },
    TR_CHECK_RECOVERY_SEED_DESC_T1B1: {
        id: 'TR_CHECK_RECOVERY_SEED_DESC_T1B1',
        defaultMessage:
            "Enter the words from your wallet backup here in the order displayed on your device. You may be asked to type some words that aren't part of your wallet backup as an additional security measure.",
        dynamic: true,
    },
    TR_CHECK_RECOVERY_SEED_DESC_T3B1: {
        id: 'TR_CHECK_RECOVERY_SEED_DESC_T3B1',
        defaultMessage:
            'Use the two-button pad to enter your wallet backup. This avoids exposing any of your sensitive information to a potentially insecure computer or web browser.',
        dynamic: true,
    },
    TR_CHECK_RECOVERY_SEED_DESC_TOUCHSCREEN: {
        id: 'TR_CHECK_RECOVERY_SEED_DESC_TOUCHSCREEN',
        defaultMessage:
            'Use the touchscreen to enter your wallet backup. This avoids exposing any of your sensitive information to a potentially insecure computer or web browser.',
        dynamic: true,
    },
    TR_SELECT_NUMBER_OF_WORDS: {
        id: 'TR_SELECT_NUMBER_OF_WORDS',
        defaultMessage: 'Select the number of words in your wallet backup',
    },
    TR_SEED_BACKUP_LENGTH: {
        id: 'TR_SEED_BACKUP_LENGTH',
        defaultMessage: 'Your wallet backup may contain 12, 18, or 24 words.',
        dynamic: true,
    },
    TR_SEED_BACKUP_LENGTH_INCLUDING_SHAMIR: {
        id: 'TR_SEED_BACKUP_LENGTH_INCLUDING_SHAMIR',
        defaultMessage: 'Your wallet backup may contain 12, 18, 20, 24, or 33 words.',
        dynamic: true,
    },
    TR_ENTER_ALL_WORDS_IN_CORRECT: {
        id: 'TR_ENTER_ALL_WORDS_IN_CORRECT',
        defaultMessage: 'Enter all words of your wallet backup in the correct order.',
    },
    TR_SEED_WORDS_ENTER_COMPUTER: {
        id: 'TR_SEED_WORDS_ENTER_COMPUTER',
        defaultMessage:
            'Enter the words from your wallet backup here in the order displayed on your Trezor.',
    },
    TR_SEED_WORDS_ENTER_TOUCHSCREEN: {
        id: 'TR_SEED_WORDS_ENTER_TOUCHSCREEN',
        defaultMessage: 'Using the touchscreen display, enter all the words in the correct order.',
        dynamic: true,
    },
    TR_SEED_WORDS_ENTER_BUTTONS: {
        id: 'TR_SEED_WORDS_ENTER_BUTTONS',
        defaultMessage: 'Use the buttons on your device to enter your wallet backup.',
    },
    TR_CHOOSE_RECOVERY_TYPE: {
        id: 'TR_CHOOSE_RECOVERY_TYPE',
        defaultMessage: 'Select recovery type',
    },
    TR_ENTER_SEED_WORDS_ON_DEVICE: {
        id: 'TR_ENTER_SEED_WORDS_ON_DEVICE',
        defaultMessage: 'Enter the words directly on your Trezor in the correct order.',
    },
    TR_SEED_CHECK_SUCCESS_TITLE: {
        id: 'TR_SEED_CHECK_SUCCESS_TITLE',
        defaultMessage: 'Wallet backup checked successfully',
    },
    TR_SEED_CHECK_SUCCESS_DESC: {
        id: 'TR_SEED_CHECK_SUCCESS_DESC',
        defaultMessage:
            'Your wallet backup is valid and has been verified successfully. Safeguard it carefully and store it in a secure, protected location. Your future access depends on it.',
    },
    TR_SEED_CHECK_FAIL_TITLE: {
        id: 'TR_SEED_CHECK_FAIL_TITLE',
        defaultMessage: 'Wallet backup check failed',
    },
    TR_WORD_DOES_NOT_EXIST: {
        id: 'TR_WORD_DOES_NOT_EXIST',
        defaultMessage: 'Word "{word}" does not exist in BIP39 wordlist.',
        description:
            'In recovery or dry run, appears when user types a string that is not a substring of any word included in bip39 word list.',
    },
    TR_BACKSPACE: {
        id: 'TR_BACKSPACE',
        defaultMessage: 'Backspace',
        description: 'Keyboard key',
    },
    TR_DRY_RUN_CHECK_ITEM_TITLE: {
        id: 'TR_DRY_RUN_CHECK_ITEM_TITLE',
        defaultMessage:
            "I understand this is a simulated check. It won't affect my Trezor or funds.",
    },
    TR_DRY_RUN_CHECK_ITEM_DESCRIPTION: {
        id: 'TR_DRY_RUN_CHECK_ITEM_DESCRIPTION',
        defaultMessage:
            "This wallet backup check is precisely the same as the normal recovery process. You should only trust the information and instructions displayed on your Trezor's screen.",
    },
    TR_ACTIVATION_IN_PROGRESS_BANNER: {
        id: 'TR_ACTIVATION_IN_PROGRESS_BANNER',
        defaultMessage: 'Activation transaction is being processed.',
    },
    TR_DEACTIVATION_IN_PROGRESS_BANNER: {
        id: 'TR_DEACTIVATION_IN_PROGRESS_BANNER',
        defaultMessage: 'Deactivation transaction is being processed.',
    },
    TR_ACTIVATE: {
        id: 'TR_ACTIVATE',
        defaultMessage: 'Activate',
    },
    TR_ACTIVATE_TOKEN: {
        id: 'TR_ACTIVATE_TOKEN',
        defaultMessage: 'Activate {token}',
    },
    TR_TOKEN_ACTIVATION_DESCRIPTION: {
        id: 'TR_TOKEN_ACTIVATION_DESCRIPTION',
        defaultMessage:
            'To receive {token} on the {network} network, you need to activate this asset first. This will increase your reserved balance by {reserve}.',
    },
    TR_ACTIVATE_MANUALLY: {
        id: 'TR_ACTIVATE_MANUALLY',
        defaultMessage: 'Activate manually',
    },
    TR_ACTIVATE_TOKEN_MANUALLY: {
        id: 'TR_ACTIVATE_TOKEN_MANUALLY',
        defaultMessage: 'Activate token manually',
    },
    TR_DEACTIVATE_TOKEN: {
        id: 'TR_DEACTIVATE_TOKEN',
        defaultMessage: 'Deactivate token',
    },
    TR_REMOVE_TOKEN: {
        id: 'TR_REMOVE_TOKEN',
        defaultMessage: 'Remove token',
    },
    TR_DEACTIVATE_TOKEN_HEADING: {
        id: 'TR_DEACTIVATE_TOKEN_HEADING',
        defaultMessage: 'Deactivate {token}',
    },
    TR_TOKEN_DEACTIVATION_DESCRIPTION: {
        id: 'TR_TOKEN_DEACTIVATION_DESCRIPTION',
        defaultMessage:
            "After deactivation, you can't receive, send, or trade this token until you activate it again. The 0.5 XLM reserve will be returned to your available balance.",
    },
    TR_CANT_DEACTIVATE_TOKEN_WITH_BALANCE: {
        id: 'TR_CANT_DEACTIVATE_TOKEN_WITH_BALANCE',
        defaultMessage: "Tokens with a balance can't be deactivated.",
    },
    TR_DEACTIVATE_TOKEN_BALANCE_WARNING: {
        id: 'TR_DEACTIVATE_TOKEN_BALANCE_WARNING',
        defaultMessage: 'To deactivate this token, transfer its remaining balance.',
    },
    TR_TOKEN_ACTIVATION_INSUFFICIENT_FUNDS: {
        id: 'TR_TOKEN_ACTIVATION_INSUFFICIENT_FUNDS',
        defaultMessage:
            'Insufficient funds. You need {required} to cover the reserve and network fee, but only {available} is available.',
    },
    TR_ASSET_CODE_INVALID: {
        id: 'TR_ASSET_CODE_INVALID',
        defaultMessage: 'Invalid asset code. Enter a valid asset code.',
    },
    TR_ASSET_CODE_OR_CONTRACT_ID: {
        id: 'TR_ASSET_CODE_OR_CONTRACT_ID',
        defaultMessage: 'Asset code or contract ID',
    },
    TR_STELLAR_CONTRACT_TOKEN_DETECTED: {
        id: 'TR_STELLAR_CONTRACT_TOKEN_DETECTED',
        defaultMessage:
            'Soroban contract token. It has no issuer and needs no trustline. Its balance is read from the contract.',
    },
    TR_STELLAR_CONTRACT_TOKEN_MEMO_UNAVAILABLE: {
        id: 'TR_STELLAR_CONTRACT_TOKEN_MEMO_UNAVAILABLE',
        defaultMessage:
            'A contract token moves in a Soroban transaction, and the network does not allow a memo on it.',
    },
    TR_STELLAR_SIMULATION_FAILED: {
        id: 'TR_STELLAR_SIMULATION_FAILED',
        defaultMessage: 'The network could not simulate this transfer: {reason}',
    },
    TR_STELLAR_RECIPIENT_MISSING_TRUSTLINE: {
        id: 'TR_STELLAR_RECIPIENT_MISSING_TRUSTLINE',
        defaultMessage:
            'The recipient has not added {symbol}. The receiving account must add this asset before it can receive it.',
    },
    TR_INACTIVE_TOKENS_EMPTY: {
        id: 'TR_INACTIVE_TOKENS_EMPTY',
        defaultMessage: 'No inactive tokens',
    },
    TR_COIN_SETTINGS: {
        id: 'TR_COIN_SETTINGS',
        defaultMessage: 'Activate assets',
    },
    TR_DASHBOARD_GET_STARTED: {
        id: 'TR_DASHBOARD_GET_STARTED',
        defaultMessage: 'Get started',
    },
    FW_CAPABILITY_UPDATE_REQUIRED: {
        id: 'FW_CAPABILITY_UPDATE_REQUIRED',
        defaultMessage: 'Firmware update required',
        description: 'Firmware is too OLD use this coin',
    },
    FW_CAPABILITY_CONNECT_OUTDATED: {
        id: 'FW_CAPABILITY_CONNECT_OUTDATED',
        defaultMessage: 'Application update required',
        description: 'Firmware is too NEW use this coin (trezor-connect is outdated)',
    },
    MODAL_ADD_ACCOUNT_NO_ACCOUNT: {
        id: 'MODAL_ADD_ACCOUNT_NO_ACCOUNT',
        defaultMessage: 'Account discovery error',
    },
    MODAL_ADD_ACCOUNT_NO_EMPTY_ACCOUNT: {
        id: 'MODAL_ADD_ACCOUNT_NO_EMPTY_ACCOUNT',
        defaultMessage: 'An empty account already exists. Use it before adding a new one.',
    },
    MODAL_ADD_ACCOUNT_PREVIOUS_EMPTY: {
        id: 'MODAL_ADD_ACCOUNT_PREVIOUS_EMPTY',
        defaultMessage: 'Previous account is empty',
    },
    MODAL_ADD_ACCOUNT_COINJOIN_LIMIT_EXCEEDED: {
        id: 'MODAL_ADD_ACCOUNT_COINJOIN_LIMIT_EXCEEDED',
        defaultMessage: 'You can have only one coinjoin account per wallet.',
    },
    MODAL_ADD_ACCOUNT_COINJOIN_DESKTOP_ONLY: {
        id: 'MODAL_ADD_ACCOUNT_COINJOIN_DESKTOP_ONLY',
        defaultMessage: 'Coinjoin account only available in the Trezor Suite desktop app.',
    },
    TR_DEVICE_IN_RECOVERY_MODE: {
        id: 'TR_DEVICE_IN_RECOVERY_MODE',
        defaultMessage: 'Your device is in recovery mode.',
    },
    TR_DEVICE_IN_RECOVERY_MODE_DESC: {
        id: 'TR_DEVICE_IN_RECOVERY_MODE_DESC',
        defaultMessage: 'This device is in recovery mode. Click the button to continue.',
    },
    TR_SUITE_STORAGE: {
        id: 'TR_SUITE_STORAGE',
        defaultMessage: 'Reset app to default',
    },
    TR_CLEAR_STORAGE: {
        id: 'TR_CLEAR_STORAGE',
        defaultMessage: 'Reset app',
    },
    TR_STORAGE_CLEARED: {
        id: 'TR_STORAGE_CLEARED',
        defaultMessage: 'Storage cleared',
    },
    TR_CLEAR_STORAGE_DESCRIPTION: {
        id: 'TR_CLEAR_STORAGE_DESCRIPTION',
        defaultMessage: 'Erase all current app data and restore the original settings.',
    },
    TR_TO_ACCESS_OTHER_WALLETS: {
        id: 'TR_TO_ACCESS_OTHER_WALLETS',
        defaultMessage: 'Connect your device to add other wallets',
    },
    TR_TO_ADD_NEW_ACCOUNT_PLEASE_CONNECT: {
        id: 'TR_TO_ADD_NEW_ACCOUNT_PLEASE_CONNECT',
        defaultMessage: 'Connect your Trezor to add new accounts.',
    },
    TR_FORGET_DEVICE_HEADING: {
        id: 'TR_FORGET_DEVICE_HEADING',
        defaultMessage: 'Forget device',
    },
    TR_FORGET_DEVICE_DESCRIPTION: {
        id: 'TR_FORGET_DEVICE_DESCRIPTION',
        defaultMessage:
            'Permanently delete all data related to your Trezor from this computer, including Bluetooth pairing and connection settings.',
    },
    TR_DEVICE_CONNECTION: {
        id: 'TR_DEVICE_CONNECTION',
        defaultMessage: 'Device connection',
    },
    TR_FORGET_DEVICE_MODAL_HEADING: {
        id: 'TR_FORGET_DEVICE_MODAL_HEADING',
        defaultMessage: 'Forget this Trezor?',
    },
    TR_FORGET_DEVICE_MODAL_BULLET_FORGET: {
        id: 'TR_FORGET_DEVICE_MODAL_BULLET_FORGET',
        defaultMessage: 'Trezor Suite will forget this Trezor.',
    },
    TR_FORGET_DEVICE_MODAL_BLUETOOTH_REMOVED_AND_DISCONNECTED: {
        id: 'TR_FORGET_DEVICE_MODAL_BLUETOOTH_REMOVED_AND_DISCONNECTED',
        defaultMessage: 'Your Trezor will be disconnected and its Bluetooth pairing removed.',
    },
    TR_FORGET_DEVICE_MODAL_BLUETOOTH_REMOVED: {
        id: 'TR_FORGET_DEVICE_MODAL_BLUETOOTH_REMOVED',
        defaultMessage: 'Bluetooth pairing will be removed',
    },
    TR_FORGET_DEVICE_MODAL_BULLET_NOT_WIPE: {
        id: 'TR_FORGET_DEVICE_MODAL_BULLET_NOT_WIPE',
        defaultMessage: "Nothing on your Trezor is erased, and your funds aren't affected.",
    },
    TR_FORGET_DEVICE_MODAL_CONFIRM: {
        id: 'TR_FORGET_DEVICE_MODAL_CONFIRM',
        defaultMessage: 'Forget device',
    },
    TR_DEVICE_HAS_BEEN_FORGOTTEN: {
        id: 'TR_DEVICE_HAS_BEEN_FORGOTTEN',
        defaultMessage: 'Device forgotten',
    },
    TR_FORGET_DEVICE_MODAL_FINISH_HEADING: {
        id: 'TR_FORGET_DEVICE_MODAL_FINISH_HEADING',
        defaultMessage: 'Remove from Bluetooth settings',
    },
    TR_FORGET_DEVICE_MODAL_ON_YOUR_COMPUTER: {
        id: 'TR_FORGET_DEVICE_MODAL_ON_YOUR_COMPUTER',
        defaultMessage: 'On your computer',
    },
    TR_FORGET_DEVICE_MODAL_ON_YOUR_TREZOR: {
        id: 'TR_FORGET_DEVICE_MODAL_ON_YOUR_TREZOR',
        defaultMessage: 'On your Trezor',
    },
    TR_FORGET_DEVICE_MODAL_REMOVE_FROM_OS: {
        id: 'TR_FORGET_DEVICE_MODAL_REMOVE_FROM_OS',
        defaultMessage:
            '<b>Go to <link>Bluetooth settings</link> and remove your Trezor.</b> If not, you might have trouble pairing it again in the future.',
    },
    TR_FORGET_DEVICE_MODAL_REMOVE_FROM_TREZOR: {
        id: 'TR_FORGET_DEVICE_MODAL_REMOVE_FROM_TREZOR',
        defaultMessage:
            '<b>Go to Pair & Connect and remove your computer.</b> This will prevent connection errors later.',
    },
    TR_FORGET_DEVICE_MODAL_IVE_REMOVED_IT: {
        id: 'TR_FORGET_DEVICE_MODAL_IVE_REMOVED_IT',
        defaultMessage: "I've removed it",
    },
    TR_FORGET_DEVICE_MODAL_FINISH_FORGETTING_HEADING: {
        id: 'TR_FORGET_DEVICE_MODAL_FINISH_FORGETTING_HEADING',
        defaultMessage: 'Finish removing this Trezor',
    },
    TR_FORGET_DEVICE_MODAL_DISCONNECT_SUBTITLE: {
        id: 'TR_FORGET_DEVICE_MODAL_DISCONNECT_SUBTITLE',
        defaultMessage: 'Disconnect your Trezor from your computer.',
    },
    RECEIVE_TITLE: {
        id: 'RECEIVE_TITLE',
        defaultMessage: 'Receive {networkDisplaySymbol}',
    },
    RECEIVE_TITLE_ASSETS: {
        id: 'RECEIVE_TITLE_ASSETS',
        defaultMessage: 'Receive assets on {network}',
    },
    RECEIVE_ASSETS_TOOLTIP: {
        id: 'RECEIVE_ASSETS_TOOLTIP',
        defaultMessage: 'Receive {networkDisplaySymbol} and any {network} token on this address.',
    },
    RECEIVE_DESC_BITCOIN: {
        id: 'RECEIVE_DESC_BITCOIN',
        defaultMessage:
            "To receive any funds you need to get a fresh receive address. It's advised to always use a fresh address, as this prevents anyone else from tracking your transactions. You can reuse an address, but we recommend not doing so unless absolutely necessary.",
    },
    RECEIVE_DESC_ETHEREUM: {
        id: 'RECEIVE_DESC_ETHEREUM',
        defaultMessage: 'Use this address to receive tokens as well.',
    },
    RECEIVE_ADDRESS: {
        id: 'RECEIVE_ADDRESS',
        defaultMessage: 'Address',
        description: 'Alternative title for alt-coins',
    },
    RECEIVE_ADDRESS_COPIED_TITLE: {
        id: 'RECEIVE_ADDRESS_COPIED_TITLE',
        defaultMessage: 'Address copied. Verify before you receive.',
    },
    RECEIVE_ADDRESS_COPIED_STEP_PASTE: {
        id: 'RECEIVE_ADDRESS_COPIED_STEP_PASTE',
        defaultMessage:
            'Paste the address into the exchange or app from where you will receive the funds.',
    },
    RECEIVE_ADDRESS_COPIED_STEP_VERIFY: {
        id: 'RECEIVE_ADDRESS_COPIED_STEP_VERIFY',
        defaultMessage: 'Verify the pasted address against your Trezor for maximum safety.',
    },
    RECEIVE_VERIFY_ON_TREZOR: {
        id: 'RECEIVE_VERIFY_ON_TREZOR',
        defaultMessage: 'Verify on Trezor',
    },
    RECEIVE_SHARE: {
        id: 'RECEIVE_SHARE',
        defaultMessage: 'Share',
    },
    RECEIVE_NEWEST_ADDRESS: {
        id: 'RECEIVE_NEWEST_ADDRESS',
        defaultMessage: 'Newest address',
    },
    RECEIVE_ADDRESS_TITLE: {
        id: 'RECEIVE_ADDRESS_TITLE',
        defaultMessage: 'Receive address',
    },
    RECEIVE_ADDRESS_HISTORY: {
        id: 'RECEIVE_ADDRESS_HISTORY',
        defaultMessage: 'Address history',
    },
    RECEIVE_SHOW_NEXT: {
        id: 'RECEIVE_SHOW_NEXT',
        defaultMessage: 'Show next',
    },
    RECEIVE_COPY_ADDRESS: {
        id: 'RECEIVE_COPY_ADDRESS',
        defaultMessage: 'Copy address',
    },
    RECEIVE_SKIP_VERIFICATION: {
        id: 'RECEIVE_SKIP_VERIFICATION',
        defaultMessage: 'Skip verification',
    },
    RECEIVE_ADDRESS_COINJOIN_DISALLOW: {
        id: 'RECEIVE_ADDRESS_COINJOIN_DISALLOW',
        defaultMessage:
            'To create additional addresses for a coinjoin account, you must ensure that you have already received bitcoin at the initial address.',
    },
    TR_RECEIVE_ADDRESS_SECURITY_CHECK_FAILED: {
        id: 'TR_RECEIVE_ADDRESS_SECURITY_CHECK_FAILED',
        defaultMessage: 'Your device may have been compromised. Do not send funds to it.',
    },
    RECEIVE_UNUSED_ADDRESS_LIMIT_REACHED: {
        id: 'RECEIVE_UNUSED_ADDRESS_LIMIT_REACHED',
        defaultMessage: 'You can generate up to 20 unused addresses.',
    },
    RECEIVE_TABLE_ADDRESS: {
        id: 'RECEIVE_TABLE_ADDRESS',
        defaultMessage: 'Address',
    },
    RECEIVE_TABLE_NOT_USED: {
        id: 'RECEIVE_TABLE_NOT_USED',
        defaultMessage: 'Unused',
    },
    TR_SHOW_MORE: {
        defaultMessage: 'Show more',
        description: 'Show more used address',
        id: 'TR_SHOW_MORE',
    },
    TR_SHOW_LESS: {
        defaultMessage: 'Show less',
        description: 'Show less used address',
        id: 'TR_SHOW_LESS',
    },
    TR_DASHBOARD_ASSET_FAILED: {
        defaultMessage: "Assets weren't loaded properly",
        description: 'Display error message in single asset (discovery partially failed)',
        id: 'TR_DASHBOARD_ASSET_FAILED',
    },
    TR_DASHBOARD_ASSETS_ERROR: {
        defaultMessage: "Assets weren't loaded properly",
        id: 'TR_DASHBOARD_ASSETS_ERROR',
    },
    TR_DASHBOARD_DISCOVERY_ERROR: {
        defaultMessage: 'Discovery error',
        id: 'TR_DASHBOARD_DISCOVERY_ERROR',
    },
    TR_DASHBOARD_DISCOVERY_ERROR_PARTIAL_DESC: {
        defaultMessage:
            "Your assets couldn't be loaded. If using a VPN, disable it and try again. {details}",
        id: 'TR_DASHBOARD_DISCOVERY_ERROR_PARTIAL_DESC',
    },
    TR_PIN: {
        id: 'TR_PIN',
        defaultMessage: 'PIN',
    },
    TR_CHANGE_PIN: {
        id: 'TR_CHANGE_PIN',
        defaultMessage: 'Change',
        description: 'Button that initiates pin change',
    },
    TR_SETUP_WIPE_CODE: {
        id: 'TR_SETUP_WIPE_CODE',
        defaultMessage: 'Set up',
    },
    TR_CHANGE_WIPE_CODE: {
        id: 'TR_CHANGE_WIPE_CODE',
        defaultMessage: 'Change',
    },
    TR_CHARGE_TREZOR_BEFORE_CONTINUING: {
        id: 'TR_CHARGE_TREZOR_BEFORE_CONTINUING',
        defaultMessage: 'Charge your Trezor before continuing',
    },
    TR_FW_INSTALL_MAY_TAKE_A_WHILE: {
        id: 'TR_FW_INSTALL_MAY_TAKE_A_WHILE',
        defaultMessage: 'This firmware installation may take some time to complete.',
    },
    TR_CHARGE_BATTERY_TO_ATLEAST: {
        id: 'TR_CHARGE_BATTERY_TO_ATLEAST',
        defaultMessage: 'Charge your Trezor to at least {percentage}% to prevent interruptions.',
    },
    TR_REMOVE_WIPE_CODE: {
        id: 'TR_REMOVE_WIPE_CODE',
        defaultMessage: 'Remove',
    },
    TR_PAYMENT_METHOD_CREDITCARD: {
        id: 'TR_PAYMENT_METHOD_CREDITCARD',
        defaultMessage: 'Credit/Debit Card',
        dynamic: true,
    },
    TR_PAYMENT_METHOD_BANKTRANSFER: {
        id: 'TR_PAYMENT_METHOD_BANKTRANSFER',
        defaultMessage: 'Bank Transfer',
        dynamic: true,
    },
    TR_PAYMENT_METHOD_WORLDPAYCREDIT: {
        id: 'TR_PAYMENT_METHOD_WORLDPAYCREDIT',
        defaultMessage: 'Worldpay Credit',
        dynamic: true,
    },
    TR_PAYMENT_METHOD_TEN31SEPA: {
        id: 'TR_PAYMENT_METHOD_TEN31SEPA',
        defaultMessage: 'TEN31 SEPA',
        dynamic: true,
    },
    TR_PAYMENT_METHOD_ACH: {
        id: 'TR_PAYMENT_METHOD_ACH',
        defaultMessage: 'ACH',
        dynamic: true,
    },
    TR_PAYMENT_METHOD_NZBANKTRANSFER: {
        id: 'TR_PAYMENT_METHOD_NZBANKTRANSFER',
        defaultMessage: 'NZ Bank Transfer',
        dynamic: true,
    },
    TR_PAYMENT_METHOD_PIX: {
        id: 'TR_PAYMENT_METHOD_PIX',
        defaultMessage: 'Pix',
        dynamic: true,
    },
    TR_PAYMENT_METHOD_PAY4FUN: {
        id: 'TR_PAYMENT_METHOD_PAY4FUN',
        defaultMessage: 'Pay4Fun',
        dynamic: true,
    },
    TR_PAYMENT_METHOD_UNKNOWN: {
        id: 'TR_PAYMENT_METHOD_UNKNOWN',
        defaultMessage: 'Unknown',
    },
    TR_DASHBOARD: {
        id: 'TR_DASHBOARD',
        defaultMessage: 'Dashboard',
    },
    TR_HOME: {
        id: 'TR_HOME',
        defaultMessage: 'Home',
    },
    TR_EARN: {
        id: 'TR_EARN',
        defaultMessage: 'Earn',
    },
    TR_APPS_EMBEDDING: {
        id: 'TR_APPS_EMBEDDING',
        defaultMessage: 'Apps embedding',
    },
    TR_WALLET: {
        id: 'TR_WALLET',
        defaultMessage: 'Accounts',
    },
    TR_LABELING_WALLET_LABEL: {
        id: 'TR_LABELING_WALLET_LABEL',
        defaultMessage: 'Wallet label',
    },
    TR_LABELING_ACCOUNT_LABEL: {
        id: 'TR_LABELING_ACCOUNT_LABEL',
        defaultMessage: 'Account label',
    },
    TR_LABELING_ADDRESS_LABEL: {
        id: 'TR_LABELING_ADDRESS_LABEL',
        defaultMessage: 'Address label',
    },
    TR_LABELING_OUTPUT_LABEL: {
        id: 'TR_LABELING_OUTPUT_LABEL',
        defaultMessage: 'Coin label',
    },
    TR_NOTIFICATIONS: {
        id: 'TR_NOTIFICATIONS',
        defaultMessage: 'Activity',
    },
    TR_HISTORY: {
        id: 'TR_HISTORY',
        defaultMessage: 'History',
        description:
            'Sidebar item and page title of the page that lists every transaction of the wallet.',
    },
    TR_NEW: {
        id: 'TR_NEW',
        defaultMessage: 'New',
    },
    TR_PERSONALIZATION: {
        id: 'TR_PERSONALIZATION',
        defaultMessage: 'Customization',
    },
    TR_ADVANCED: {
        id: 'TR_ADVANCED',
        defaultMessage: 'Danger area',
    },
    TR_BACKUP_CREATED: {
        id: 'TR_BACKUP_CREATED',
        defaultMessage: 'Wallet backup created successfully',
    },
    TR_WALLET_CREATED_NOT_SECURED: {
        id: 'TR_WALLET_CREATED_NOT_SECURED',
        defaultMessage: 'Wallet created, but not secured',
    },
    TR_WALLET_CREATED_NOT_SECURED_DESCRIPTION: {
        id: 'TR_WALLET_CREATED_NOT_SECURED_DESCRIPTION',
        defaultMessage:
            "If your Trezor is lost, stolen, or damaged, you won't be able to regain access to your assets without a wallet backup. Finish setting up your Trezor, then create a wallet backup in device settings.",
    },
    TR_CONTINUE_TO_PIN: {
        id: 'TR_CONTINUE_TO_PIN',
        defaultMessage: 'Continue to PIN',
    },
    TR_REMOVE: {
        id: 'TR_REMOVE',
        defaultMessage: 'Remove',
    },
    TR_REMOVE_NON_RECOMMENDED_CHARACTERS: {
        id: 'TR_REMOVE_NON_RECOMMENDED_CHARACTERS',
        defaultMessage: 'Remove non-recommended characters',
    },
    TR_FIRMWARE_STATUS_INSTALLATION_COMPLETED: {
        id: 'TR_FIRMWARE_STATUS_INSTALLATION_COMPLETED',
        defaultMessage: 'Completed',
    },
    TR_FIRMWARE_IS_UP_TO_DATE: {
        id: 'TR_FIRMWARE_IS_UP_TO_DATE',
        defaultMessage: 'Firmware ready',
    },
    TR_REBOOT_INTO_BOOTLOADER: {
        id: 'TR_REBOOT_INTO_BOOTLOADER',
        defaultMessage: "Update your Trezor's firmware",
    },
    TR_RECONNECT_IN_BOOTLOADER: {
        id: 'TR_RECONNECT_IN_BOOTLOADER',
        defaultMessage: 'Reconnect your Trezor in bootloader mode',
    },
    TR_RECONNECT_IN_BOOTLOADER_SUCCESS: {
        id: 'TR_RECONNECT_IN_BOOTLOADER_SUCCESS',
        defaultMessage: 'Device is now ready',
    },
    TR_RECONNECT_IN_NORMAL: {
        id: 'TR_RECONNECT_IN_NORMAL',
        defaultMessage: 'Reconnect your device',
    },
    TR_VERSION: {
        id: 'TR_VERSION',
        defaultMessage: 'Version {version}',
    },
    TR_INSTALLING: {
        id: 'TR_INSTALLING',
        defaultMessage: 'Installing firmware',
        description: 'One of states during firmware update. Waiting for install to finish',
    },
    TR_DOWNLOADING: {
        id: 'TR_DOWNLOADING',
        defaultMessage: 'Downloading...',
        description: 'Indicating that app is downloading data from external source',
    },
    TR_VERIFYING_SIGNATURE: {
        id: 'TR_VERIFYING_SIGNATURE',
        defaultMessage: 'Verifying signature',
        description: 'Indicating that app is verifying the signature of a file',
    },
    TR_SECURITY_CHECKPOINT_GOT_SEED: {
        id: 'TR_SECURITY_CHECKPOINT_GOT_SEED',
        defaultMessage: 'Do you have your wallet backup?',
    },
    TR_BEFORE_ANY_FURTHER_ACTIONS: {
        id: 'TR_BEFORE_ANY_FURTHER_ACTIONS',
        defaultMessage:
            'In the unlikely event of a firmware update issue, you may need your wallet backup to restore access. Check your wallet backup before you continue.',
    },
    TR_CONTINUE_ONLY_WITH_SEED: {
        id: 'TR_CONTINUE_ONLY_WITH_SEED',
        defaultMessage: 'Continue only if you have your wallet backup',
    },
    TR_CONTINUE_ONLY_WITH_SEED_DESCRIPTION: {
        id: 'TR_CONTINUE_ONLY_WITH_SEED_DESCRIPTION',
        defaultMessage:
            "If you don't have your wallet backup, not even Trezor Support can help you recover your assets if your device is reset. If you have multiple wallet backups, make sure that you have the correct one ready and easily accessible to recover this specific Trezor.",
    },
    TR_CONTINUE_ONLY_WITH_SEED_DESCRIPTION_2: {
        id: 'TR_CONTINUE_ONLY_WITH_SEED_DESCRIPTION_2',
        defaultMessage:
            'Before proceeding, verify your wallet backup. This quick and easy check ensures your wallet backup is accurate.',
    },
    TR_SWITCH_FIRMWARE_NO_BACKUP: {
        id: 'TR_SWITCH_FIRMWARE_NO_BACKUP',
        defaultMessage:
            "You may lose access to your assets on this wallet without a wallet backup. If you're confident that this wallet is empty, proceed, but do so at your own risk.",
    },
    TR_SWITCH_FIRMWARE_NO_BACKUP_2: {
        id: 'TR_SWITCH_FIRMWARE_NO_BACKUP_2',
        defaultMessage:
            'In all cases, we strongly recommend creating a wallet backup. With a wallet backup, your assets are safe and secure even if your Trezor gets lost, stolen, or damaged.',
    },
    TR_FIRMWARE_SWITCH_WARNING_1: {
        id: 'TR_FIRMWARE_SWITCH_WARNING_1',
        defaultMessage:
            'This action will <b>wipe all your device data</b>, including wallets, keys, and accounts.',
    },
    TR_FIRMWARE_SWITCH_WARNING_2: {
        id: 'TR_FIRMWARE_SWITCH_WARNING_2',
        defaultMessage:
            'To regain access to your coins, you must <b>recover your wallet using your wallet backup</b>. Ensure your wallet backup is accessible and legible.',
    },
    TR_FIRMWARE_SWITCH_WARNING_3: {
        id: 'TR_FIRMWARE_SWITCH_WARNING_3',
        defaultMessage:
            "If you don't have your wallet backup, there's no way to recover your coins!",
    },
    TR_READ_AND_UNDERSTOOD: {
        id: 'TR_READ_AND_UNDERSTOOD',
        defaultMessage: "I've read and understand the warnings above.",
    },
    TR_WIPE_AND_REINSTALL: {
        id: 'TR_WIPE_AND_REINSTALL',
        defaultMessage: 'Wipe device & reinstall',
    },
    TR_TOR: {
        id: 'TR_TOR',
        defaultMessage: 'Tor',
    },
    TR_COULD_NOT_RETRIEVE_DATA: {
        id: 'TR_COULD_NOT_RETRIEVE_DATA',
        defaultMessage: 'Could not retrieve data',
    },
    TR_HEX_FORMAT: {
        id: 'TR_HEX_FORMAT',
        defaultMessage: 'Hex format',
        description:
            'Label of the switch reading the message as hex instead of text in Sign and Verify form',
    },
    TR_YOUR_DEVICE_IS_SEEDLESS: {
        id: 'TR_YOUR_DEVICE_IS_SEEDLESS',
        defaultMessage: "Your device is in seedless mode and can't be used with this wallet.",
    },
    TR_DEVICE_NOT_INITIALIZED: {
        id: 'TR_DEVICE_NOT_INITIALIZED',
        defaultMessage: "Your device isn't set up.",
        description:
            'Device not initialized means that it has no cryptographic secret lives in it and it must be either recovered from seed or newly generated.',
    },
    TR_DEVICE_NOT_INITIALIZED_TEXT: {
        id: 'TR_DEVICE_NOT_INITIALIZED_TEXT',
        defaultMessage: "We'll guide you through the process and get you started right away.",
    },
    TR_GO_TO_ONBOARDING: {
        id: 'TR_GO_TO_ONBOARDING',
        defaultMessage: 'Set up my Trezor',
    },
    TR_GO_TO_SETTINGS: {
        id: 'TR_GO_TO_SETTINGS',
        defaultMessage: 'Go to settings',
    },
    TR_NO_FIRMWARE: {
        id: 'TR_NO_FIRMWARE',
        defaultMessage: 'Firmware not installed',
    },
    TR_NO_FIRMWARE_EXPLAINED: {
        id: 'TR_NO_FIRMWARE_EXPLAINED',
        defaultMessage: 'Install firmware before using this device.',
    },
    TR_UNKNOWN_DEVICE: {
        id: 'TR_UNKNOWN_DEVICE',
        defaultMessage: 'Unknown device',
    },
    TR_SEE_DETAILS: {
        id: 'TR_SEE_DETAILS',
        defaultMessage: 'See details',
    },
    TR_FIRMWARE_UPDATE_REQUIRED_EXPLAINED: {
        id: 'TR_FIRMWARE_UPDATE_REQUIRED_EXPLAINED',
        defaultMessage:
            "Your Trezor's firmware is no longer supported. Update to continue using your device.",
    },
    FW_CORRUPTED_REINSTALL_REQUIRED: {
        id: 'FW_CORRUPTED_REINSTALL_REQUIRED',
        defaultMessage: "Reinstall your Trezor's firmware.",
    },
    TR_FIRMWARE_CORRUPTED_REQUIRED_EXPLAINED: {
        id: 'TR_FIRMWARE_CORRUPTED_REQUIRED_EXPLAINED',
        defaultMessage:
            'Firmware installation may have stopped unexpectedly. Reinstall firmware to continue.',
    },
    TR_DEVICE_IN_BOOTLOADER: {
        id: 'TR_DEVICE_IN_BOOTLOADER',
        defaultMessage: 'The device is in bootloader mode.',
    },
    TR_LOCALIZATION: {
        id: 'TR_LOCALIZATION',
        defaultMessage: 'Localization',
        description: 'Used as language localization (translation of the application)',
    },
    TR_APP: {
        id: 'TR_APP',
        defaultMessage: 'App',
        description: 'Application shorthand name',
    },
    TR_APPLICATION: {
        id: 'TR_APPLICATION',
        defaultMessage: 'Application',
        description: 'Computer program.',
    },
    TR_LABEL_REQUIREMENTS: {
        id: 'TR_LABEL_REQUIREMENTS',
        defaultMessage:
            'Enter a name up to {length} characters, using English letters, numbers, and supported special characters.',
        description: 'How many characters may be in device label and of what type.',
    },
    TR_LABEL_ERROR_LENGTH: {
        id: 'TR_LABEL_ERROR_LENGTH',
        defaultMessage: 'Must be {length} characters or less',
    },
    TR_LABEL_ERROR_CHARACTERS: {
        id: 'TR_LABEL_ERROR_CHARACTERS',
        defaultMessage: 'Unsupported characters',
        description: 'Device name can only use standard ASCII characters',
    },
    TR_I_HAVE_ENOUGH_TIME_TO_DO: {
        id: 'TR_I_HAVE_ENOUGH_TIME_TO_DO',
        defaultMessage: 'I have enough time to back up my wallet',
    },
    TR_ONCE_YOU_BEGIN_THIS_PROCESS: {
        id: 'TR_ONCE_YOU_BEGIN_THIS_PROCESS',
        defaultMessage:
            "This process only takes a few minutes, but you can't pause or restart it once you start.",
    },
    TR_I_AM_IN_SAFE_PRIVATE_OR: {
        id: 'TR_I_AM_IN_SAFE_PRIVATE_OR',
        defaultMessage: "I'm in a safe, private space",
    },
    TR_MANUAL_TOKEN_ACTIVATION_DESCRIPTION: {
        id: 'TR_MANUAL_TOKEN_ACTIVATION_DESCRIPTION',
        defaultMessage: 'To activate a token, enter its asset code and issuer address.',
    },
    TR_MAKE_SURE_NO_ONE_CAN_PEEK: {
        id: 'TR_MAKE_SURE_NO_ONE_CAN_PEEK',
        defaultMessage:
            'Ensure no one can see your screen over your shoulder, and no cameras can capture it. Your wallet backup should remain confidential and seen only by you.',
    },
    TR_I_UNDERSTAND_SEED_IS_IMPORTANT: {
        id: 'TR_I_UNDERSTAND_SEED_IS_IMPORTANT',
        defaultMessage:
            'I accept that keeping my wallet backup safe & secure is my sole responsibility',
    },
    TR_BACKUP_SEED_IS_ULTIMATE: {
        id: 'TR_BACKUP_SEED_IS_ULTIMATE',
        defaultMessage:
            "If you ever need to restore your wallet, you'll need your wallet backup. Keep it safe and secure. If your wallet backup is lost, no one can recover it for you—not even Trezor Support.",
    },
    TR_FIRMWARE_IS_POTENTIALLY_RISKY: {
        id: 'TR_FIRMWARE_IS_POTENTIALLY_RISKY',
        defaultMessage:
            "Updating firmware carries risks. If something goes wrong, the device may be wiped, and you'll need your wallet backup to restore access. Create a wallet backup before updating.",
    },
    ONBOARDING_UNEXPECTED_DEVICE_DIFFERENT_HEADING: {
        id: 'ONBOARDING_UNEXPECTED_DEVICE_DIFFERENT_HEADING',
        defaultMessage: "You're using a different Trezor",
    },
    ONBOARDING_UNEXPECTED_DEVICE_DIFFERENT_P1: {
        id: 'ONBOARDING_UNEXPECTED_DEVICE_DIFFERENT_P1',
        defaultMessage:
            "This Trezor doesn't match the one previously used. Reconnect the correct device.",
    },
    ONBOARDING_UNEXPECTED_DEVICE_DIFFERENT_P2: {
        id: 'ONBOARDING_UNEXPECTED_DEVICE_DIFFERENT_P2',
        defaultMessage: 'Want to use this Trezor instead? Start again.',
    },
    TR_ONBOARDING_SELECTED_OPTIMAL_BACKUP_TYPE: {
        id: 'TR_ONBOARDING_SELECTED_OPTIMAL_BACKUP_TYPE',
        defaultMessage:
            "We've selected the <primary>optimal wallet backup type</primary> for your Trezor.",
    },
    TR_ONBOARDING_SELECTED_DEFAULT_BACKUP_TYPE: {
        id: 'TR_ONBOARDING_SELECTED_DEFAULT_BACKUP_TYPE',
        defaultMessage:
            "We've selected the <primary>default backup type</primary> for your wallet based on your device.",
    },
    TR_ONBOARDING_WILL_CREATE_BACKUP_TYPE: {
        id: 'TR_ONBOARDING_WILL_CREATE_BACKUP_TYPE',
        defaultMessage:
            'Your Trezor will create a new wallet based on<br></br>the selected wallet backup type.',
    },
    TR_ONBOARDING_BACKUP_TYPE: {
        id: 'TR_ONBOARDING_BACKUP_TYPE',
        defaultMessage: 'Wallet backup type',
    },
    TR_ONBOARDING_SEED_TYPE_SINGLE_SEED: {
        id: 'TR_ONBOARDING_SEED_TYPE_SINGLE_SEED',
        defaultMessage: 'Single-share Backup',
    },
    TR_ONBOARDING_SEED_TYPE_SINGLE_SEED_DESCRIPTION: {
        id: 'TR_ONBOARDING_SEED_TYPE_SINGLE_SEED_DESCRIPTION',
        defaultMessage: 'Generates a single set of 20 words that can fully recover your wallet.',
    },
    TR_ONBOARDING_SEED_TYPE_ADVANCED: {
        id: 'TR_ONBOARDING_SEED_TYPE_ADVANCED',
        defaultMessage: 'Multi-share Backup',
    },
    TR_ONBOARDING_SEED_TYPE_ADVANCED_DESCRIPTION: {
        id: 'TR_ONBOARDING_SEED_TYPE_ADVANCED_DESCRIPTION',
        defaultMessage:
            'Generates multiple 20-word shares (wordlists). Set the minimum number of shares required to fully recover your wallet.',
    },
    TR_ONBOARDING_SEED_TYPE_12_WORDS: {
        id: 'TR_ONBOARDING_SEED_TYPE_12_WORDS',
        defaultMessage: '12-word wallet backup',
    },
    TR_ONBOARDING_SEED_TYPE_24_WORDS: {
        id: 'TR_ONBOARDING_SEED_TYPE_24_WORDS',
        defaultMessage: '24-word wallet backup',
    },
    TR_ONBOARDING_BACKUP_TYPE_DEFAULT: {
        id: 'TR_ONBOARDING_BACKUP_TYPE_DEFAULT',
        defaultMessage: 'Default',
    },
    TR_ONBOARDING_BACKUP_TYPE_ADVANCED: {
        id: 'TR_ONBOARDING_BACKUP_TYPE_ADVANCED',
        defaultMessage: 'Advanced',
    },
    TR_ONBOARDING_BACKUP_CATEGORY_20_WORD_BACKUPS: {
        id: 'TR_ONBOARDING_BACKUP_CATEGORY_20_WORD_BACKUPS',
        defaultMessage: '20-word wallet backup types',
    },
    TR_ONBOARDING_BACKUP_TYPE_UPGRADABLE_TO_MULTI: {
        id: 'TR_ONBOARDING_BACKUP_TYPE_UPGRADABLE_TO_MULTI',
        defaultMessage: 'Supports upgrade to Multi-share Backup',
    },
    TR_ONBOARDING_BACKUP_TYPE_12_WORDS_DEFAULT_NOTE: {
        id: 'TR_ONBOARDING_BACKUP_TYPE_12_WORDS_DEFAULT_NOTE',
        defaultMessage:
            "Generates a single set of 12 words that fits on your device's wallet backup card (recovery seed card), making it easy to write down accurately.",
    },
    TR_ONBOARDING_BACKUP_TYPE_12_DEFAULT_TOOLTIP: {
        id: 'TR_ONBOARDING_BACKUP_TYPE_12_DEFAULT_TOOLTIP',
        defaultMessage: 'Default is the recommended option for your Trezor.',
    },
    TR_THESE_WONT_ALLOW_YOU_UPGRADE_HEADER: {
        id: 'TR_THESE_WONT_ALLOW_YOU_UPGRADE_HEADER',
        defaultMessage: "Secure & reliable—can't be upgraded to Multi-share Backup",
    },
    TR_THESE_WONT_ALLOW_YOU_UPGRADE: {
        id: 'TR_THESE_WONT_ALLOW_YOU_UPGRADE',
        defaultMessage:
            "Generates a single set of 12 or 24 words that can fully recover your wallet. A legacy wallet backup can't be upgraded to a Multi-share Backup. <a>Learn more</a>",
    },
    TR_NEW_WALLET: {
        id: 'TR_NEW_WALLET',
        defaultMessage: 'Create a new wallet',
    },
    TR_RECOVER_WALLET: {
        id: 'TR_RECOVER_WALLET',
        defaultMessage: 'Recover a wallet',
    },
    TR_WALLET_BACKUP_CREATED: {
        defaultMessage: 'Wallet backup created',
        id: 'TR_WALLET_BACKUP_CREATED',
    },
    TR_WALLET_BACKUP_CREATED_DESCRIPTION: {
        defaultMessage: 'Make sure you store your wallet backup in a secure, private place.',
        id: 'TR_WALLET_BACKUP_CREATED_DESCRIPTION',
    },
    TR_WALLET_BACKUP_TYPE: {
        id: 'TR_WALLET_BACKUP_TYPE',
        defaultMessage: 'Wallet backup type',
    },
    TR_CREATE_WALLET_DEFAULT_OPTION_DISABLED_TOOLTIP: {
        id: 'TR_CREATE_WALLET_DEFAULT_OPTION_DISABLED_TOOLTIP',
        defaultMessage: 'Update your device firmware to enable the Single-share Backup feature.',
    },
    TR_CREATE_WALLET_DEFAULT_OPTION_TOOLTIP: {
        id: 'TR_CREATE_WALLET_DEFAULT_OPTION_TOOLTIP',
        defaultMessage: 'Recommended option for a simple, flexible setup.',
    },
    TR_ONBOARDING_BACKUP_OLDER_BACKUP_TYPES_SHORT: {
        id: 'TR_ONBOARDING_BACKUP_OLDER_BACKUP_TYPES_SHORT',
        defaultMessage: 'Legacy wallet backup types',
    },
    TR_ONBOARDING_BACKUP_LEGACY_WARNING: {
        id: 'TR_ONBOARDING_BACKUP_LEGACY_WARNING',
        defaultMessage:
            "This can't be upgraded to a Multi-share Backup. For more flexibility, use the default Single-share Backup.",
    },
    TR_ONBOARDING_BACKUP_SHAMIR_WARNING: {
        id: 'TR_ONBOARDING_BACKUP_SHAMIR_WARNING',
        defaultMessage:
            "This backup type allows for <strong>future upgrades</strong> but includes 20 words, which <strong>won't fit</strong> on the 12-word paper card packaged with your Trezor. <strong>Write them in numbered order on durable paper and don't store them anywhere digital.</strong>",
    },
    TR_ONBOARDING_CANNOT_SELECT_SEED_TYPE: {
        id: 'TR_ONBOARDING_CANNOT_SELECT_SEED_TYPE',
        defaultMessage: 'Trezor will create your new wallet.',
    },
    TR_ONBOARDING_SELECT_SEED_TYPE_CONTINUE: {
        id: 'TR_ONBOARDING_SELECT_SEED_TYPE_CONTINUE',
        defaultMessage: 'Continue',
    },
    TR_CREATE_WALLET: {
        id: 'TR_CREATE_WALLET',
        defaultMessage: 'Create a new wallet',
        description:
            'Used for button triggering seed creation (reset device call) if shamir/non-shamir selection is not available.',
    },
    TR_CHECK_FINGERPRINT: {
        id: 'TR_CHECK_FINGERPRINT',
        defaultMessage: 'Check fingerprint',
        description:
            'This appears when updating some ancient firmwares. Fingerprint is cryptographic signature of the target firmware.',
    },
    TR_ONBOARDING_NEW_FW_DESCRIPTION: {
        id: 'TR_ONBOARDING_NEW_FW_DESCRIPTION',
        defaultMessage:
            'New firmware is available. Update your device now, or finish setup first and update later in Trezor Suite.',
    },
    TR_FIRMWARE_NEW_FW_DESCRIPTION: {
        id: 'TR_FIRMWARE_NEW_FW_DESCRIPTION',
        defaultMessage: 'New firmware is available. Update your device now.',
    },
    TR_FIRMWARE_REINSTALL_FW_DESCRIPTION: {
        id: 'TR_FIRMWARE_REINSTALL_FW_DESCRIPTION',
        defaultMessage:
            'Your device already has the latest firmware installed. You can reinstall it at any time if needed.',
    },
    TR_SWITCH_TO_BITCOIN_ONLY_DESCRIPTION: {
        id: 'TR_SWITCH_TO_BITCOIN_ONLY_DESCRIPTION',
        defaultMessage:
            '{bitcoinOnly} firmware only works with Bitcoin transactions. If you want to access and manage all of your coins, just switch your device firmware back to {regular} anytime by using your wallet backup.',
    },
    TR_SWITCH_TO_REGULAR_DESCRIPTION: {
        id: 'TR_SWITCH_TO_REGULAR_DESCRIPTION',
        defaultMessage:
            "{regular} firmware allows your device to access and manage all of your coins. {bitcoinOnly} firmware only works with Bitcoin transactions. You can change your device's firmware at anytime by using your wallet backup.",
    },
    TR_BITCOIN_ONLY_UNAVAILABLE: {
        id: 'TR_BITCOIN_ONLY_UNAVAILABLE',
        defaultMessage:
            'Before switching to {bitcoinOnly}, you need to upgrade your firmware to the latest version.',
    },
    TR_EXPERIMENTAL_FEATURES: {
        id: 'TR_EXPERIMENTAL_FEATURES',
        defaultMessage: 'Experimental',
        description: 'Section title for Early Access program so far',
    },
    TR_EXPERIMENTAL_NFT_SECTION: {
        id: 'TR_EXPERIMENTAL_NFT_SECTION',
        defaultMessage: 'NFTs (non-fungible tokens)',
    },
    TR_EXPERIMENTAL_NFT_SECTION_DESCRIPTION: {
        id: 'TR_EXPERIMENTAL_NFT_SECTION_DESCRIPTION',
        defaultMessage:
            "Add an NFT section to Tron and EVM-based chain accounts, allowing you to view NFTs. Sending NFTs isn't currently supported.",
    },
    TR_EXPERIMENTAL_FEATURES_ALLOW: {
        id: 'TR_EXPERIMENTAL_FEATURES_ALLOW',
        defaultMessage: 'Experimental features',
    },
    TR_EXPERIMENTAL_FEATURES_DESCRIPTION: {
        id: 'TR_EXPERIMENTAL_FEATURES_DESCRIPTION',
        defaultMessage:
            'Turn on experimental features that are in testing, may be unstable, and might not have long-term support.',
    },
    TR_EXPERIMENTAL_FEATURES_WARNING_IF_ENABLED: {
        id: 'TR_EXPERIMENTAL_FEATURES_WARNING_IF_ENABLED',
        defaultMessage: 'For experienced users only. Use at your own risk.',
    },
    TR_GO_TO_EXP_FEATURE: {
        id: 'TR_GO_TO_EXP_FEATURE',
        defaultMessage: 'Open',
    },
    TR_EXPERIMENTAL_PASSWORD_MANAGER: {
        id: 'TR_EXPERIMENTAL_PASSWORD_MANAGER',
        defaultMessage: 'Migrate Dropbox passwords',
    },
    TR_EXPERIMENTAL_PASSWORD_MANAGER_DESCRIPTION: {
        id: 'TR_EXPERIMENTAL_PASSWORD_MANAGER_DESCRIPTION',
        defaultMessage:
            'Use this utility to retrieve passwords stored on Dropbox and secured by Trezor. Designed for former users of the Trezor Password Manager Chrome extension.',
    },
    TR_EXPERIMENTAL_TOR_EXTERNAL: {
        id: 'TR_EXPERIMENTAL_TOR_EXTERNAL',
        defaultMessage: 'Tor external',
    },
    TR_EXPERIMENTAL_TOR_EXTERNAL_DESCRIPTION: {
        id: 'TR_EXPERIMENTAL_TOR_EXTERNAL_DESCRIPTION',
        defaultMessage:
            'Connect to Tor daemon running on port 9050, rather than using the one bundled with Trezor Suite.',
    },
    TR_EXPERIMENTAL_TOR_EXTERNAL_PORT: {
        id: 'TR_EXPERIMENTAL_TOR_EXTERNAL_PORT',
        defaultMessage: 'Tor external port',
    },
    TR_EXPERIMENTAL_TOR_EXTERNAL_PORT_DESCRIPTION: {
        id: 'TR_EXPERIMENTAL_TOR_EXTERNAL_PORT_DESCRIPTION',
        defaultMessage:
            'Use Tor daemon running in an external process instead of the one bundled with Trezor Suite.',
    },
    TR_EXPERIMENTAL_NETWORKS: {
        id: 'TR_EXPERIMENTAL_NETWORKS',
        defaultMessage: '{networkNames} {count, plural, one {network} other {networks}}',
    },
    TR_EXPERIMENTAL_NETWORKS_DESCRIPTION: {
        id: 'TR_EXPERIMENTAL_NETWORKS_DESCRIPTION',
        defaultMessage:
            'Send and receive transactions on the {networkNames} {count, plural, one {network} other {networks}}.',
    },
    TR_EXPERIMENTAL_TESTNET_NETWORKS: {
        id: 'TR_EXPERIMENTAL_TESTNET_NETWORKS',
        defaultMessage: 'Testnet networks',
    },
    TR_EXPERIMENTAL_TESTNET_NETWORKS_DESCRIPTION: {
        id: 'TR_EXPERIMENTAL_TESTNET_NETWORKS_DESCRIPTION',
        defaultMessage: 'Send and receive transactions on testnet networks.',
    },
    TR_EXPERIMENTAL_SUITE_SYNC_TITLE: {
        id: 'TR_EXPERIMENTAL_SUITE_SYNC_TITLE',
        defaultMessage: 'Suite Sync',
    },
    TR_TRON_STAKE_CONSENT_MODAL_DESCRIPTION: {
        id: 'TR_TRON_STAKE_CONSENT_MODAL_DESCRIPTION',
        defaultMessage: 'You retain full ownership of your TRX — only your votes are delegated.',
    },
    TR_TRON_STAKE_CONSENT_MODAL_BANNER_1_TEXT: {
        id: 'TR_TRON_STAKE_CONSENT_MODAL_BANNER_1_TEXT',
        defaultMessage:
            'Vote for Luganodes or P2P.org to receive TRX rewards and help support the security and stability of the Tron network.',
    },
    TR_TRON_STAKE_CONSENT_MODAL_BANNER_2_TEXT: {
        id: 'TR_TRON_STAKE_CONSENT_MODAL_BANNER_2_TEXT',
        defaultMessage:
            'Use Trezor Suite to securely delegate your voting rights to Luganodes or P2P.org. Earn rewards, rely on trusted Super Representatives, and keep full ownership of your TRX at all times. To process rewards correctly, your voting transaction ID is shared with the Trezor backend.',
    },
    TR_TRON_STAKE_CONSENT_MODAL_CONSENT_TEXT: {
        id: 'TR_TRON_STAKE_CONSENT_MODAL_CONSENT_TEXT',
        defaultMessage:
            'I accept the Terms of Service of <p2p>P2P.org</p2p> and <luganodes>Luganodes</luganodes> and agree to freeze my TRX and vote for these representatives.',
    },
    TR_TRON_VOTE_CONSENT_MODAL_HEADING: {
        id: 'TR_TRON_VOTE_CONSENT_MODAL_HEADING',
        defaultMessage: 'Vote for {representativeName}',
    },
    TR_TRON_VOTE_CONSENT_MODAL_DESCRIPTION: {
        id: 'TR_TRON_VOTE_CONSENT_MODAL_DESCRIPTION',
        defaultMessage: 'You retain full ownership of your TRX — only your votes are delegated.',
    },
    TR_TRON_VOTE_CONSENT_MODAL_CONSENT_TEXT: {
        id: 'TR_TRON_VOTE_CONSENT_MODAL_CONSENT_TEXT',
        defaultMessage:
            "I acknowledge <a>{representativeName}'s Terms of Service</a> and consent to delegate my votes to {representativeName}.",
    },
    TR_TRON_VOTE_CONSENT_MODAL_BANNER_1_TEXT: {
        id: 'TR_TRON_VOTE_CONSENT_MODAL_BANNER_1_TEXT',
        defaultMessage:
            'Vote for {representativeName} to receive TRX rewards and help support the security and stability of the Tron network.',
    },
    TR_TRON_VOTE_CONSENT_MODAL_BANNER_2_TEXT: {
        id: 'TR_TRON_VOTE_CONSENT_MODAL_BANNER_2_TEXT',
        defaultMessage:
            'Use Trezor Suite to securely delegate your voting rights to {representativeName}. Earn rewards, rely on a trusted Super Representative, and keep full ownership of your TRX at all times. To process rewards correctly, your voting transaction ID is shared with the Trezor backend.',
    },
    TR_TRON_BANDWIDTH: {
        id: 'TR_TRON_BANDWIDTH',
        defaultMessage: 'Bandwidth',
    },
    TR_TRON_ENERGY: {
        id: 'TR_TRON_ENERGY',
        defaultMessage: 'Energy',
    },
    TR_TRON_RESOURCE: {
        id: 'TR_TRON_RESOURCE',
        defaultMessage: 'Resource',
    },
    TR_TRON_BANDWIDTH_TOOLTIP: {
        id: 'TR_TRON_BANDWIDTH_TOOLTIP',
        defaultMessage:
            'Used for basic transactions, such as sending TRX. If it runs out, TRX is burned to cover network fees. It refills within 24 hours.',
    },
    TR_TRON_ENERGY_TOOLTIP: {
        id: 'TR_TRON_ENERGY_TOOLTIP',
        defaultMessage:
            'Used for smart contract actions, such as sending tokens. If it runs out, TRX is burned to cover network fees. You get Energy by freezing TRX, and it refills every 24 hours.',
    },
    TR_TRON_FEE_BANDWIDTH: {
        id: 'TR_TRON_FEE_BANDWIDTH',
        defaultMessage: '{count} bandwidth',
    },
    TR_TRON_FEE_ENERGY: {
        id: 'TR_TRON_FEE_ENERGY',
        defaultMessage: '{count} energy',
    },
    TR_TRON_FEE_LIMIT: {
        id: 'TR_TRON_FEE_LIMIT',
        defaultMessage: 'Energy fee limit (SUN)',
    },
    TR_TRON_FEE_LIMIT_BELOW_RECOMMENDED: {
        id: 'TR_TRON_FEE_LIMIT_BELOW_RECOMMENDED',
        defaultMessage: 'Fee limit too low',
    },
    TR_TRON_NOTE: {
        id: 'TR_TRON_NOTE',
        defaultMessage: 'Note',
    },
    TR_TRON_NOTE_ADD: {
        id: 'TR_TRON_NOTE_ADD',
        defaultMessage: 'Add note',
    },
    TR_TRON_NOTE_ADD_TOOLTIP: {
        id: 'TR_TRON_NOTE_ADD_TOOLTIP',
        defaultMessage: 'Add a note to the transaction.',
    },
    TR_TRON_NOTE_TOO_LONG: {
        id: 'TR_TRON_NOTE_TOO_LONG',
        defaultMessage: 'The note is too long',
    },
    TR_TRON_NOTE_INFO: {
        id: 'TR_TRON_NOTE_INFO',
        defaultMessage: 'Adds 1 {networkDisplaySymbol} to the network fee.',
    },
    TR_FEE_LIMIT: {
        id: 'TR_FEE_LIMIT',
        defaultMessage: 'Fee limit',
    },
    TR_TRON_TX_CREATE_ACCOUNT: {
        id: 'TR_TRON_TX_CREATE_ACCOUNT',
        defaultMessage: 'Create account',
    },
    TR_TRON_TX_UPDATE_ACCOUNT: {
        id: 'TR_TRON_TX_UPDATE_ACCOUNT',
        defaultMessage: 'Update account',
    },
    TR_TRON_TX_VOTED_VOTES: {
        id: 'TR_TRON_TX_VOTED_VOTES',
        defaultMessage: 'Voted with {votes} {votes, plural, one {vote} other {votes}}',
    },
    TR_TRON_TX_DELEGATE_RESOURCE: {
        id: 'TR_TRON_TX_DELEGATE_RESOURCE',
        defaultMessage: 'Delegate resource',
    },
    TR_TRON_TX_UNDELEGATE_RESOURCE: {
        id: 'TR_TRON_TX_UNDELEGATE_RESOURCE',
        defaultMessage: 'Undelegate resource',
    },
    TR_NS_SHRINK_SIDEBAR: {
        id: 'TR_NS_SHRINK_SIDEBAR',
        defaultMessage: 'Shrink sidebar',
    },
    TR_NS_EXPAND_SIDEBAR: {
        id: 'TR_NS_EXPAND_SIDEBAR',
        defaultMessage: 'Expand sidebar',
    },
    TR_NS_BACK: {
        id: 'TR_NS_BACK',
        defaultMessage: 'Back',
    },
    TR_NS_FORWARD: {
        id: 'TR_NS_FORWARD',
        defaultMessage: 'Forward',
    },
    TR_NS_SEARCH_PLACEHOLDER: {
        id: 'TR_NS_SEARCH_PLACEHOLDER',
        defaultMessage: 'Search assets, accounts or addresses…',
    },
    TR_NS_REFRESH: {
        id: 'TR_NS_REFRESH',
        defaultMessage: 'Refresh balances',
    },
    TR_NS_REFRESH_SUCCESS: {
        id: 'TR_NS_REFRESH_SUCCESS',
        defaultMessage: 'Balances and prices are up to date',
    },
    TR_NS_REFRESH_PARTIAL: {
        id: 'TR_NS_REFRESH_PARTIAL',
        defaultMessage: "Couldn't update {networks}. Showing the last known balances.",
    },
    TR_NS_REFRESH_OFFLINE: {
        id: 'TR_NS_REFRESH_OFFLINE',
        defaultMessage: "You're offline. Showing the last known balances.",
    },
    TR_NS_CLOSE: {
        id: 'TR_NS_CLOSE',
        defaultMessage: 'Close',
    },
    TR_NS_TOTAL_BALANCE: {
        id: 'TR_NS_TOTAL_BALANCE',
        defaultMessage: 'Total balance',
    },
    TR_NS_SEVEN_DAYS: {
        id: 'TR_NS_SEVEN_DAYS',
        defaultMessage: '7 days',
    },
    TR_NS_RECEIVE: {
        id: 'TR_NS_RECEIVE',
        defaultMessage: 'Receive',
    },
    TR_NS_SEND: {
        id: 'TR_NS_SEND',
        defaultMessage: 'Send',
    },
    TR_NS_BUY: {
        id: 'TR_NS_BUY',
        defaultMessage: 'Buy',
    },
    TR_NS_SELL: {
        id: 'TR_NS_SELL',
        defaultMessage: 'Sell',
    },
    TR_NS_ACCOUNTS: {
        id: 'TR_NS_ACCOUNTS',
        defaultMessage: 'Accounts',
    },
    TR_NS_NEW_ACCOUNT: {
        id: 'TR_NS_NEW_ACCOUNT',
        defaultMessage: 'New account',
    },
    TR_NS_ACCOUNT_CREATED: {
        id: 'TR_NS_ACCOUNT_CREATED',
        defaultMessage: 'Account created',
    },
    TR_NS_TOKEN_COUNT: {
        id: 'TR_NS_TOKEN_COUNT',
        defaultMessage: '{count, plural, one {# token} other {# tokens}}',
    },
    TR_NS_ASSET_COUNT: {
        id: 'TR_NS_ASSET_COUNT',
        defaultMessage: '{count, plural, one {# asset} other {# assets}}',
    },
    TR_NS_READY_TO_RECEIVE: {
        id: 'TR_NS_READY_TO_RECEIVE',
        defaultMessage: 'Ready to receive',
    },
    TR_NS_OPEN: {
        id: 'TR_NS_OPEN',
        defaultMessage: 'Open',
    },
    TR_NS_OPEN_ACCOUNT: {
        id: 'TR_NS_OPEN_ACCOUNT',
        defaultMessage: 'Open {name}',
    },
    TR_NS_ASSETS: {
        id: 'TR_NS_ASSETS',
        defaultMessage: 'Assets',
    },
    TR_NS_ACCOUNT_DETAILS: {
        id: 'TR_NS_ACCOUNT_DETAILS',
        defaultMessage: 'Account details',
    },
    TR_NS_EMPTY_WALLET: {
        id: 'TR_NS_EMPTY_WALLET',
        defaultMessage: 'Receive crypto to start using it.',
    },
    TR_NS_ACCOUNT_NAME: {
        id: 'TR_NS_ACCOUNT_NAME',
        defaultMessage: 'Name',
    },
    TR_NS_ACCOUNT_ICON: {
        id: 'TR_NS_ACCOUNT_ICON',
        defaultMessage: 'Icon',
    },
    TR_NS_ACCOUNT_COLOUR: {
        id: 'TR_NS_ACCOUNT_COLOUR',
        defaultMessage: 'Colour',
    },
    TR_NS_CREATE_ACCOUNT: {
        id: 'TR_NS_CREATE_ACCOUNT',
        defaultMessage: 'Create account',
    },
    TR_NS_CANCEL: {
        id: 'TR_NS_CANCEL',
        defaultMessage: 'Cancel',
    },
    TR_NS_SAVE: {
        id: 'TR_NS_SAVE',
        defaultMessage: 'Save',
    },
    TR_NS_CHOOSE_ACCOUNT: {
        id: 'TR_NS_CHOOSE_ACCOUNT',
        defaultMessage: 'Choose an account',
    },
    TR_NS_CHOOSE_ASSET: {
        id: 'TR_NS_CHOOSE_ASSET',
        defaultMessage: 'Choose an asset',
    },
    TR_NS_NO_NETWORKS_YET: {
        id: 'TR_NS_NO_NETWORKS_YET',
        defaultMessage:
            'This account has no networks yet. Connect your Trezor and add one in Account details.',
    },
    TR_NS_NOTHING_TO_SEND: {
        id: 'TR_NS_NOTHING_TO_SEND',
        defaultMessage: 'There is nothing to send from this account yet.',
    },
    TR_NS_HISTORY: {
        id: 'TR_NS_HISTORY',
        defaultMessage: 'History',
    },
    TR_NS_ACCOUNT_SUMMARY: {
        id: 'TR_NS_ACCOUNT_SUMMARY',
        defaultMessage: 'Account {number} · {count, plural, one {# network} other {# networks}}',
    },
    TR_NS_EDIT: {
        id: 'TR_NS_EDIT',
        defaultMessage: 'Edit',
    },
    TR_NS_ACCOUNT_UPDATED: {
        id: 'TR_NS_ACCOUNT_UPDATED',
        defaultMessage: 'Account updated',
    },
    TR_NS_NETWORKS: {
        id: 'TR_NS_NETWORKS',
        defaultMessage: 'Networks',
    },
    TR_NS_ADD: {
        id: 'TR_NS_ADD',
        defaultMessage: 'Add',
    },
    TR_NS_NETWORKS_DESCRIPTION: {
        id: 'TR_NS_NETWORKS_DESCRIPTION',
        defaultMessage:
            'Each network has its own keys and settings. Networks are added when you first receive on them, or you can add one yourself.',
    },
    TR_NS_NETWORK_FAILED: {
        id: 'TR_NS_NETWORK_FAILED',
        defaultMessage: "Couldn't load this network. Showing nothing for it until it loads again.",
    },
    TR_NS_NETWORK_HIDDEN: {
        id: 'TR_NS_NETWORK_HIDDEN',
        defaultMessage: 'Hidden',
    },
    TR_NS_NO_NETWORKS: {
        id: 'TR_NS_NO_NETWORKS',
        defaultMessage: 'No networks yet.',
    },
    TR_NS_ARCHIVE_ACCOUNT: {
        id: 'TR_NS_ARCHIVE_ACCOUNT',
        defaultMessage: 'Archive account',
    },
    TR_NS_ARCHIVE_DESCRIPTION: {
        id: 'TR_NS_ARCHIVE_DESCRIPTION',
        defaultMessage: 'Hide it from every page. You can get it back in Settings.',
    },
    TR_NS_ARCHIVE_CONFIRM: {
        id: 'TR_NS_ARCHIVE_CONFIRM',
        defaultMessage: 'You are archiving this account, but you can always get it back.',
    },
    TR_NS_ACCOUNT_ARCHIVED: {
        id: 'TR_NS_ACCOUNT_ARCHIVED',
        defaultMessage: 'Account archived',
    },
    TR_NS_MAIN_CANNOT_BE_ARCHIVED: {
        id: 'TR_NS_MAIN_CANNOT_BE_ARCHIVED',
        defaultMessage: "The Main account can't be archived.",
    },
    TR_NS_NETWORK_TITLE: {
        id: 'TR_NS_NETWORK_TITLE',
        defaultMessage: '{network} network',
    },
    TR_NS_ACCOUNT_TYPE: {
        id: 'TR_NS_ACCOUNT_TYPE',
        defaultMessage: 'Account type',
    },
    TR_NS_DERIVATION_PATH: {
        id: 'TR_NS_DERIVATION_PATH',
        defaultMessage: 'Derivation path',
    },
    TR_NS_PUBLIC_KEY: {
        id: 'TR_NS_PUBLIC_KEY',
        defaultMessage: 'Public key',
    },
    TR_NS_SHOW_PUBLIC_KEY: {
        id: 'TR_NS_SHOW_PUBLIC_KEY',
        defaultMessage: 'Show public key',
    },
    TR_NS_NONCE: {
        id: 'TR_NS_NONCE',
        defaultMessage: 'Nonce',
    },
    TR_NS_COPY: {
        id: 'TR_NS_COPY',
        defaultMessage: 'Copy',
    },
    TR_NS_ADDRESS_TYPES: {
        id: 'TR_NS_ADDRESS_TYPES',
        defaultMessage: 'Address types',
    },
    TR_NS_ADDRESS_TYPES_DESCRIPTION: {
        id: 'TR_NS_ADDRESS_TYPES_DESCRIPTION',
        defaultMessage:
            'Turning a type off hides it and its balance. Your bitcoin stays where it is.',
    },
    TR_NS_HIDE_NETWORK: {
        id: 'TR_NS_HIDE_NETWORK',
        defaultMessage: 'Hide network',
    },
    TR_NS_SHOW_NETWORK: {
        id: 'TR_NS_SHOW_NETWORK',
        defaultMessage: 'Show network',
    },
    TR_NS_HIDE_NETWORK_CONFIRM: {
        id: 'TR_NS_HIDE_NETWORK_CONFIRM',
        defaultMessage:
            'This network holds funds in this account. Hiding it takes them out of your totals. They stay where they are.',
    },
    TR_NS_LAST_NETWORK: {
        id: 'TR_NS_LAST_NETWORK',
        defaultMessage: 'An account always keeps at least one network.',
    },
    TR_NS_ASSET_DETAILS: {
        id: 'TR_NS_ASSET_DETAILS',
        defaultMessage: 'Asset details',
    },
    TR_NS_ASSET_IN_ACCOUNT: {
        id: 'TR_NS_ASSET_IN_ACCOUNT',
        defaultMessage: '{symbol} in {account}',
    },
    TR_NS_BALANCE: {
        id: 'TR_NS_BALANCE',
        defaultMessage: 'Balance',
    },
    TR_NS_AVAILABLE: {
        id: 'TR_NS_AVAILABLE',
        defaultMessage: 'Available',
    },
    TR_NS_STAKED: {
        id: 'TR_NS_STAKED',
        defaultMessage: 'Staked',
    },
    TR_NS_KEPT_AS_RESERVE: {
        id: 'TR_NS_KEPT_AS_RESERVE',
        defaultMessage: 'Kept as reserve',
    },
    TR_NS_TOKEN: {
        id: 'TR_NS_TOKEN',
        defaultMessage: 'Token',
    },
    TR_NS_CONTRACT_ADDRESS: {
        id: 'TR_NS_CONTRACT_ADDRESS',
        defaultMessage: 'Contract address',
    },
    TR_NS_HIDE_TOKEN: {
        id: 'TR_NS_HIDE_TOKEN',
        defaultMessage: 'Hide token',
    },
    TR_NS_SHOW_TOKEN: {
        id: 'TR_NS_SHOW_TOKEN',
        defaultMessage: 'Show token',
    },
    TR_NS_TOKEN_HIDDEN: {
        id: 'TR_NS_TOKEN_HIDDEN',
        defaultMessage: 'Token hidden',
    },
    TR_NS_TOKEN_SHOWN: {
        id: 'TR_NS_TOKEN_SHOWN',
        defaultMessage: 'Token shown',
    },
    TR_NS_NETWORK: {
        id: 'TR_NS_NETWORK',
        defaultMessage: 'Network',
    },
    TR_NS_NETWORK_SETTINGS: {
        id: 'TR_NS_NETWORK_SETTINGS',
        defaultMessage: 'Network settings for this account',
    },
    TR_NS_ARCHIVED_ACCOUNTS: {
        id: 'TR_NS_ARCHIVED_ACCOUNTS',
        defaultMessage: 'Archived accounts',
    },
    TR_NS_ARCHIVED_ACCOUNTS_DESCRIPTION: {
        id: 'TR_NS_ARCHIVED_ACCOUNTS_DESCRIPTION',
        defaultMessage: 'Archived accounts are hidden from every page and stay out of your totals.',
    },
    TR_NS_RECOVER: {
        id: 'TR_NS_RECOVER',
        defaultMessage: 'Recover',
    },
    TR_NS_ACCOUNT_RECOVERED: {
        id: 'TR_NS_ACCOUNT_RECOVERED',
        defaultMessage: 'Account recovered',
    },
    TR_NS_TX_DETAILS: {
        id: 'TR_NS_TX_DETAILS',
        defaultMessage: 'Transaction',
    },
    TR_NS_TX_PENDING: {
        id: 'TR_NS_TX_PENDING',
        defaultMessage: 'Pending',
    },
    TR_NS_TX_CONFIRMED: {
        id: 'TR_NS_TX_CONFIRMED',
        defaultMessage: 'Confirmed',
    },
    TR_NS_TX_FAILED: {
        id: 'TR_NS_TX_FAILED',
        defaultMessage: 'Failed',
    },
    TR_NS_TX_SUSPICIOUS: {
        id: 'TR_NS_TX_SUSPICIOUS',
        defaultMessage: 'Suspicious',
    },
    TR_NS_TX_YOU_PAID: {
        id: 'TR_NS_TX_YOU_PAID',
        defaultMessage: 'You paid',
    },
    TR_NS_TX_YOU_GOT: {
        id: 'TR_NS_TX_YOU_GOT',
        defaultMessage: 'You got',
    },
    TR_NS_TX_YOU_WOULD_HAVE_GOT: {
        id: 'TR_NS_TX_YOU_WOULD_HAVE_GOT',
        defaultMessage: "You'd have got",
    },
    TR_NS_TX_UNLIMITED: {
        id: 'TR_NS_TX_UNLIMITED',
        defaultMessage: 'Unlimited {symbol}',
    },
    TR_NS_TX_NO_FUNDS_MOVED: {
        id: 'TR_NS_TX_NO_FUNDS_MOVED',
        defaultMessage: 'No funds moved',
    },
    TR_NS_TX_SCAM_WARNING: {
        id: 'TR_NS_TX_SCAM_WARNING',
        defaultMessage: "Looks like a scam. Don't send anything back to it.",
    },
    TR_NS_TX_FAILED_WARNING: {
        id: 'TR_NS_TX_FAILED_WARNING',
        defaultMessage: 'This transaction failed. Nothing but the fee left your account.',
    },
    TR_NS_TX_FAILED_REASON: {
        id: 'TR_NS_TX_FAILED_REASON',
        defaultMessage: 'This transaction failed: {reason}',
    },
    TR_NS_TX_OVERVIEW: {
        id: 'TR_NS_TX_OVERVIEW',
        defaultMessage: 'Overview',
    },
    TR_NS_TX_NETWORK_DETAILS: {
        id: 'TR_NS_TX_NETWORK_DETAILS',
        defaultMessage: 'Network details',
    },
    TR_NS_TX_FROM: {
        id: 'TR_NS_TX_FROM',
        defaultMessage: 'From',
    },
    TR_NS_TX_TO: {
        id: 'TR_NS_TX_TO',
        defaultMessage: 'To',
    },
    TR_NS_TX_WITH: {
        id: 'TR_NS_TX_WITH',
        defaultMessage: 'With',
    },
    TR_NS_TX_ALLOWED: {
        id: 'TR_NS_TX_ALLOWED',
        defaultMessage: 'Allowed',
    },
    TR_NS_TX_MEMO: {
        id: 'TR_NS_TX_MEMO',
        defaultMessage: 'Memo',
    },
    TR_NS_TX_FEE: {
        id: 'TR_NS_TX_FEE',
        defaultMessage: 'Fee',
    },
    TR_NS_TX_FEE_RATE: {
        id: 'TR_NS_TX_FEE_RATE',
        defaultMessage: 'Fee rate',
    },
    TR_NS_TX_TOTAL: {
        id: 'TR_NS_TX_TOTAL',
        defaultMessage: 'Total',
    },
    TR_NS_TX_NETWORK: {
        id: 'TR_NS_TX_NETWORK',
        defaultMessage: 'Network',
    },
    TR_NS_TX_BLOCK: {
        id: 'TR_NS_TX_BLOCK',
        defaultMessage: 'Block',
    },
    TR_NS_TX_MINED: {
        id: 'TR_NS_TX_MINED',
        defaultMessage: 'Mined',
    },
    TR_NS_TX_SENT_AT: {
        id: 'TR_NS_TX_SENT_AT',
        defaultMessage: 'Sent',
    },
    TR_NS_TX_ID: {
        id: 'TR_NS_TX_ID',
        defaultMessage: 'Transaction ID',
    },
    TR_NS_TX_INPUTS_OUTPUTS: {
        id: 'TR_NS_TX_INPUTS_OUTPUTS',
        defaultMessage: 'Inputs and outputs',
    },
    TR_NS_TX_PAID_BY_SENDER: {
        id: 'TR_NS_TX_PAID_BY_SENDER',
        defaultMessage: 'Paid by the sender',
    },
    TR_NS_TX_NONCE: {
        id: 'TR_NS_TX_NONCE',
        defaultMessage: 'Nonce',
    },
    TR_NS_TX_GAS_USED: {
        id: 'TR_NS_TX_GAS_USED',
        defaultMessage: 'Gas used',
    },
    TR_NS_TX_BASE_FEE: {
        id: 'TR_NS_TX_BASE_FEE',
        defaultMessage: 'Base fee',
    },
    TR_NS_TX_PRIORITY_FEE: {
        id: 'TR_NS_TX_PRIORITY_FEE',
        defaultMessage: 'Priority fee',
    },
    TR_NS_TX_L1_FEE: {
        id: 'TR_NS_TX_L1_FEE',
        defaultMessage: 'L1 fee',
    },
    TR_NS_TX_METHOD: {
        id: 'TR_NS_TX_METHOD',
        defaultMessage: 'Method',
    },
    TR_NS_TX_INPUTS: {
        id: 'TR_NS_TX_INPUTS',
        defaultMessage: 'Inputs',
    },
    TR_NS_TX_OUTPUTS: {
        id: 'TR_NS_TX_OUTPUTS',
        defaultMessage: 'Outputs',
    },
    TR_NS_TX_DEPOSIT: {
        id: 'TR_NS_TX_DEPOSIT',
        defaultMessage: 'Deposit',
    },
    TR_NS_TX_ENERGY: {
        id: 'TR_NS_TX_ENERGY',
        defaultMessage: 'Energy',
    },
    TR_NS_TX_BANDWIDTH: {
        id: 'TR_NS_TX_BANDWIDTH',
        defaultMessage: 'Bandwidth',
    },
    TR_NS_TX_LEDGER: {
        id: 'TR_NS_TX_LEDGER',
        defaultMessage: 'Ledger',
    },
    TR_NS_TX_DESTINATION_TAG: {
        id: 'TR_NS_TX_DESTINATION_TAG',
        defaultMessage: 'Destination tag',
    },
    TR_NS_TX_SPEED_UP: {
        id: 'TR_NS_TX_SPEED_UP',
        defaultMessage: 'Speed up',
    },
    TR_NS_TX_CANCEL: {
        id: 'TR_NS_TX_CANCEL',
        defaultMessage: 'Cancel transaction',
    },
    TR_NS_TX_RETRY_SWAP: {
        id: 'TR_NS_TX_RETRY_SWAP',
        defaultMessage: 'Try the swap again',
    },
    TR_NS_TX_OPEN_EXPLORER: {
        id: 'TR_NS_TX_OPEN_EXPLORER',
        defaultMessage: 'Open in explorer',
    },
    TR_NS_TX_NOT_FOUND: {
        id: 'TR_NS_TX_NOT_FOUND',
        defaultMessage: 'This transaction is no longer in the list.',
    },
    TR_NS_NO_RESULTS: {
        id: 'TR_NS_NO_RESULTS',
        defaultMessage: 'No results',
    },
    TR_NS_ACTIVITY: {
        id: 'TR_NS_ACTIVITY',
        defaultMessage: 'Activity',
    },
    TR_NS_SEE_ALL: {
        id: 'TR_NS_SEE_ALL',
        defaultMessage: 'See all',
    },
    TR_NS_SEARCH_RECENT: {
        id: 'TR_NS_SEARCH_RECENT',
        defaultMessage: 'Recent searches',
    },
    TR_NS_SEARCH_CLEAR: {
        id: 'TR_NS_SEARCH_CLEAR',
        defaultMessage: 'Clear',
    },
    TR_NS_SEARCH_ASSETS: {
        id: 'TR_NS_SEARCH_ASSETS',
        defaultMessage: 'Assets',
    },
    TR_NS_SEARCH_ACCOUNTS: {
        id: 'TR_NS_SEARCH_ACCOUNTS',
        defaultMessage: 'Accounts',
    },
    TR_NS_SEARCH_PAGES: {
        id: 'TR_NS_SEARCH_PAGES',
        defaultMessage: 'Pages and settings',
    },
    TR_NS_SEARCH_ACTIONS: {
        id: 'TR_NS_SEARCH_ACTIONS',
        defaultMessage: 'Actions',
    },
    TR_NS_SEARCH_NOTHING_FOUND: {
        id: 'TR_NS_SEARCH_NOTHING_FOUND',
        defaultMessage: 'Nothing found for "{query}"',
    },
    TR_NS_SEARCH_RECEIVE_DESCRIPTION: {
        id: 'TR_NS_SEARCH_RECEIVE_DESCRIPTION',
        defaultMessage: 'Show an address to get paid',
    },
    TR_NS_SEARCH_ACCOUNT_COUNT: {
        id: 'TR_NS_SEARCH_ACCOUNT_COUNT',
        defaultMessage: '{count, plural, one {# account} other {# accounts}}',
    },
    TR_NS_SEARCH_SETTINGS_TAB: {
        id: 'TR_NS_SEARCH_SETTINGS_TAB',
        defaultMessage: 'Settings · {tab}',
    },
    TR_NS_SEARCH_RESULTS: {
        id: 'TR_NS_SEARCH_RESULTS',
        defaultMessage: 'Search results',
    },
    TR_NS_ACCOUNT_BALANCE: {
        id: 'TR_NS_ACCOUNT_BALANCE',
        defaultMessage: 'Account balance',
    },
    TR_NS_EMPTY_ACCOUNT: {
        id: 'TR_NS_EMPTY_ACCOUNT',
        defaultMessage: 'Nothing in {name} yet. Receive crypto to start using it.',
    },
    TR_NS_ACCOUNT_NOT_FOUND: {
        id: 'TR_NS_ACCOUNT_NOT_FOUND',
        defaultMessage: 'This account is not in the wallet.',
    },
    TR_NS_PRICE: {
        id: 'TR_NS_PRICE',
        defaultMessage: 'Price',
    },
    TR_NS_IN_ACCOUNT: {
        id: 'TR_NS_IN_ACCOUNT',
        defaultMessage: 'In {account}',
    },
    TR_NS_ASSET_SUBLINE_IN: {
        id: 'TR_NS_ASSET_SUBLINE_IN',
        defaultMessage: 'in {account}',
    },
    TR_NS_YOUR_BALANCE: {
        id: 'TR_NS_YOUR_BALANCE',
        defaultMessage: 'Your balance · {count, plural, one {# account} other {# accounts}}',
    },
    TR_NS_ALSO_IN_OTHER_ACCOUNTS: {
        id: 'TR_NS_ALSO_IN_OTHER_ACCOUNTS',
        defaultMessage: 'Also in your other accounts',
    },
    TR_NS_IN_YOUR_ACCOUNTS: {
        id: 'TR_NS_IN_YOUR_ACCOUNTS',
        defaultMessage: 'In your accounts',
    },
    TR_NS_SWAP: {
        id: 'TR_NS_SWAP',
        defaultMessage: 'Swap',
    },
    TR_NS_ALL: {
        id: 'TR_NS_ALL',
        defaultMessage: 'All',
    },
    TR_NS_NO_ACTIVITY: {
        id: 'TR_NS_NO_ACTIVITY',
        defaultMessage: 'No transactions yet.',
    },
    TR_NS_HOME: {
        id: 'TR_NS_HOME',
        defaultMessage: 'Home',
    },
    TR_EXPERIMENTAL_NORTH_STAR: {
        id: 'TR_EXPERIMENTAL_NORTH_STAR',
        defaultMessage: 'North Star layout (proof of concept)',
    },
    TR_EXPERIMENTAL_NORTH_STAR_DESCRIPTION: {
        id: 'TR_EXPERIMENTAL_NORTH_STAR_DESCRIPTION',
        defaultMessage:
            'Multi-chain accounts on Home, a top bar with search and refresh, and details in a side panel. Names, icons and colours of accounts stay on this computer.',
    },
    TR_EXPERIMENTAL_GAP_LIMIT: {
        id: 'TR_EXPERIMENTAL_GAP_LIMIT',
        defaultMessage: 'Gap limit',
    },
    TR_EXPERIMENTAL_GAP_LIMIT_DESCRIPTION: {
        id: 'TR_EXPERIMENTAL_GAP_LIMIT_DESCRIPTION',
        defaultMessage:
            'Allow your Trezor to scan wallet addresses beyond the default 20 unused addresses during recovery if transactions are missing.',
    },
    TR_EXPERIMENTAL_MCP_SERVER: {
        id: 'TR_EXPERIMENTAL_MCP_SERVER',
        defaultMessage: 'MCP server',
    },
    TR_EXPERIMENTAL_MCP_SERVER_DESCRIPTION: {
        id: 'TR_EXPERIMENTAL_MCP_SERVER_DESCRIPTION',
        defaultMessage:
            'Enable the MCP (Model Context Protocol) server to allow AI agents interact with your Trezor. The server runs on localhost only.',
    },
    TR_MCP_CLIENT_CONFIGURATION: {
        id: 'TR_MCP_CLIENT_CONFIGURATION',
        defaultMessage: 'Client configuration',
    },
    TR_MCP_PASTE_COMMAND: {
        id: 'TR_MCP_PASTE_COMMAND',
        defaultMessage: 'Paste this command into your terminal.',
    },
    TR_MCP_ADD_JSON_CONFIG: {
        id: 'TR_MCP_ADD_JSON_CONFIG',
        defaultMessage: 'Add this JSON to your client config file.',
    },
    TR_MCP_REGENERATE_TOKEN: {
        id: 'TR_MCP_REGENERATE_TOKEN',
        defaultMessage: 'Regenerate token',
    },
    TR_MCP_REGENERATE_TOKEN_HEADING: {
        id: 'TR_MCP_REGENERATE_TOKEN_HEADING',
        defaultMessage: 'Regenerate MCP Token',
    },
    TR_MCP_REGENERATE_TOKEN_DESCRIPTION: {
        id: 'TR_MCP_REGENERATE_TOKEN_DESCRIPTION',
        defaultMessage:
            "This will invalidate your current token. All connected MCP clients will be disconnected, and you'll need to update them with the new token.",
    },
    TR_EXPERIMENTAL_SLIP24: {
        id: 'TR_EXPERIMENTAL_SLIP24',
        defaultMessage: 'SLIP-24 (clear signing)',
    },
    TR_EXPERIMENTAL_SLIP24_DESCRIPTION: {
        id: 'TR_EXPERIMENTAL_SLIP24_DESCRIPTION',
        defaultMessage:
            'View transaction details on your Trezor in a human-readable format before confirming.',
    },
    TR_EXPERIMENTAL_SLIP24_UNAVAILABLE: {
        id: 'TR_EXPERIMENTAL_SLIP24_UNAVAILABLE',
        defaultMessage: 'SLIP-24 is temporarily unavailable.',
    },
    TR_EARLY_ACCESS: {
        id: 'TR_EARLY_ACCESS',
        defaultMessage: 'Early Access Program',
    },
    TR_EARLY_ACCESS_ENABLED: {
        id: 'TR_EARLY_ACCESS_ENABLED',
        defaultMessage: 'Early Access Program opted in',
        description: 'Title in settings if Early Access is active.',
    },
    TR_EARLY_ACCESS_DESCRIPTION: {
        id: 'TR_EARLY_ACCESS_DESCRIPTION',
        defaultMessage:
            "Test the latest product features before they're released to all Trezor users.",
    },
    TR_EARLY_ACCESS_DESCRIPTION_ENABLED: {
        id: 'TR_EARLY_ACCESS_DESCRIPTION_ENABLED',
        defaultMessage: 'Opt out if you no longer want priority access to new features.',
    },
    TR_EARLY_ACCESS_ENABLE: {
        id: 'TR_EARLY_ACCESS_ENABLE',
        defaultMessage: 'Opt in',
    },
    TR_EARLY_ACCESS_STAY_IN: {
        id: 'TR_EARLY_ACCESS_STAY_IN',
        defaultMessage: 'Stay in',
    },
    TR_EARLY_ACCESS_DISABLE: {
        id: 'TR_EARLY_ACCESS_DISABLE',
        defaultMessage: 'Opt out',
    },
    TR_EARLY_ACCESS_ENABLE_CONFIRM: {
        id: 'TR_EARLY_ACCESS_ENABLE_CONFIRM',
        defaultMessage: 'Opt in',
    },
    TR_EARLY_ACCESS_ENABLE_CONFIRM_TITLE: {
        id: 'TR_EARLY_ACCESS_ENABLE_CONFIRM_TITLE',
        defaultMessage:
            "Get early access to the latest product features before they're released publicly.",
    },
    TR_EARLY_ACCESS_ENABLE_CONFIRM_DESCRIPTION: {
        id: 'TR_EARLY_ACCESS_ENABLE_CONFIRM_DESCRIPTION',
        defaultMessage: 'Opt out anytime.',
    },
    TR_EARLY_ACCESS_ENABLE_CONFIRM_CHECK: {
        id: 'TR_EARLY_ACCESS_ENABLE_CONFIRM_CHECK',
        defaultMessage:
            'I understand this allows me to test pre-release software, which may contain errors that affect the normal operation of Trezor Suite.',
    },
    TR_EARLY_ACCESS_ENABLE_CONFIRM_TOOLTIP: {
        id: 'TR_EARLY_ACCESS_ENABLE_CONFIRM_TOOLTIP',
        defaultMessage: 'Check the field above first',
    },
    TR_EARLY_ACCESS_JOINED_TITLE: {
        id: 'TR_EARLY_ACCESS_JOINED_TITLE',
        defaultMessage: 'Early Access Program opted in',
    },
    TR_EARLY_ACCESS_JOINED_DESCRIPTION: {
        id: 'TR_EARLY_ACCESS_JOINED_DESCRIPTION',
        defaultMessage: 'Check for updates now or on the next launch.',
    },
    TR_EARLY_ACCESS_SKIP_CHECK: {
        id: 'TR_EARLY_ACCESS_SKIP_CHECK',
        defaultMessage: 'Check on next launch',
    },
    TR_EARLY_ACCESS_CHECK_UPDATE: {
        id: 'TR_EARLY_ACCESS_CHECK_UPDATE',
        defaultMessage: 'Check now',
    },
    TR_EARLY_ACCESS_LEFT_TITLE: {
        id: 'TR_EARLY_ACCESS_LEFT_TITLE',
        defaultMessage: "You've opted out of the Early Access Program.",
    },
    TR_EARLY_ACCESS_LEFT_DESCRIPTION: {
        id: 'TR_EARLY_ACCESS_LEFT_DESCRIPTION',
        defaultMessage:
            'To get to the latest public release of Trezor Suite, click "Download stable" and reinstall the app.',
    },
    TR_EARLY_ACCESS_SKIP_REINSTALL: {
        id: 'TR_EARLY_ACCESS_SKIP_REINSTALL',
        defaultMessage: 'Close',
        description:
            "User already left EAP, just don't want to download latest stable release now.",
    },
    TR_EARLY_ACCESS_REINSTALL: {
        id: 'TR_EARLY_ACCESS_REINSTALL',
        defaultMessage: 'Download stable',
    },
    TR_EARLY_ACCESS_DISABLE_CONFIRM_TITLE: {
        id: 'TR_EARLY_ACCESS_DISABLE_CONFIRM_TITLE',
        defaultMessage: 'Opt out of the Early Access Program?',
    },
    TR_EARLY_ACCESS_DISABLE_CONFIRM_DESCRIPTION: {
        id: 'TR_EARLY_ACCESS_DISABLE_CONFIRM_DESCRIPTION',
        defaultMessage: 'Click "Opt out" to stop checking for beta releases.',
    },
    TR_EXPORT_TO_FILE: {
        id: 'TR_EXPORT_TO_FILE',
        defaultMessage: 'Export to file',
    },
    LOG_INCLUDE_BALANCE_TITLE: {
        id: 'LOG_INCLUDE_BALANCE_TITLE',
        defaultMessage: 'Include sensitive information',
    },
    LOG_INCLUDE_BALANCE_DESCRIPTION: {
        id: 'LOG_INCLUDE_BALANCE_DESCRIPTION',
        defaultMessage:
            "Enabling this option adds sensitive info—like balances, transaction IDs, device labels, device ID, and public addresses—to the application log. If your issue isn't related, you can safely keep it off.",
    },
    LOG_DESCRIPTION: {
        id: 'LOG_DESCRIPTION',
        defaultMessage:
            'This log contains essential technical information about Trezor Suite and may be needed when contacting Trezor Support.',
    },
    TR_RECEIVED: {
        id: 'TR_RECEIVED',
        defaultMessage: 'Received',
        description: 'Used in graph tooltip: Received x USD/BTC',
    },
    TR_SENT: {
        id: 'TR_SENT',
        defaultMessage: 'Sent',
        description: 'Used in graph tooltip: Sent x USD/BTC',
    },
    TR_SWITCH_TO_BOOTLOADER_HOLD_BOTH_BUTTONS: {
        id: 'TR_SWITCH_TO_BOOTLOADER_HOLD_BOTH_BUTTONS',
        defaultMessage: 'Press and hold both buttons while connecting the USB cable.',
    },
    TR_SWITCH_TO_BOOTLOADER_HOLD_LEFT_BUTTON: {
        id: 'TR_SWITCH_TO_BOOTLOADER_HOLD_LEFT_BUTTON',
        defaultMessage: 'Press and hold the left button while connecting the USB cable.',
    },
    TR_SWITCH_TO_BOOTLOADER_SWIPE_YOUR_FINGERS: {
        id: 'TR_SWITCH_TO_BOOTLOADER_SWIPE_YOUR_FINGERS',
        defaultMessage: 'Swipe your finger across the touchscreen while connecting the USB cable.',
    },
    BACKUP_BACKUP_ALREADY_FINISHED_HEADING: {
        id: 'BACKUP_BACKUP_ALREADY_FINISHED_HEADING',
        defaultMessage: 'Wallet backup already finished',
    },
    BACKUP_BACKUP_ALREADY_FINISHED_DESCRIPTION: {
        id: 'BACKUP_BACKUP_ALREADY_FINISHED_DESCRIPTION',
        defaultMessage:
            'The connected device already has a wallet backup. You should have the wallet backup written down and hidden in a safe place.',
    },
    BACKUP_BACKUP_ALREADY_FAILED_HEADING: {
        id: 'BACKUP_BACKUP_ALREADY_FAILED_HEADING',
        defaultMessage: 'Wallet backup failed',
    },
    BACKUP_BACKUP_ALREADY_FAILED_DESCRIPTION: {
        id: 'BACKUP_BACKUP_ALREADY_FAILED_DESCRIPTION',
        defaultMessage:
            'The last wallet backup attempt on this device failed. You can only back up your wallet once.',
    },
    TR_NFC_BACKUP_HEADING: {
        id: 'TR_NFC_BACKUP_HEADING',
        defaultMessage: 'Wallet backup tags',
    },
    TR_NFC_BACKUP_RESILIENCE: {
        id: 'TR_NFC_BACKUP_RESILIENCE',
        defaultMessage: 'You can recover your wallet even if 1 tag is lost, stolen, or damaged.',
    },
    TR_NFC_BACKUP_THRESHOLD_DESCRIPTION: {
        id: 'TR_NFC_BACKUP_THRESHOLD_DESCRIPTION',
        defaultMessage:
            "Any 2 of your 3 tags are enough to recover your wallet. It doesn't matter which ones you use.",
    },
    TR_NFC_BACKUP_CONTINUE_WITH_NFC: {
        id: 'TR_NFC_BACKUP_CONTINUE_WITH_NFC',
        defaultMessage: 'Continue with wallet backup tags',
    },
    TR_NFC_BACKUP_CHOOSE_DIFFERENT_TYPE: {
        id: 'TR_NFC_BACKUP_CHOOSE_DIFFERENT_TYPE',
        defaultMessage: 'Select another type',
    },
    TR_NFC_BACKUP_THREE_TAGS: {
        id: 'TR_NFC_BACKUP_THREE_TAGS',
        defaultMessage: 'Back up your wallet with 3 wallet backup tags',
    },
    TR_NFC_BACKUP_THREE_TAGS_DESCRIPTION: {
        id: 'TR_NFC_BACKUP_THREE_TAGS_DESCRIPTION',
        defaultMessage: 'Each tag stores 1 of the 3 unique shares of your wallet backup.',
    },
    TR_NFC_BACKUP_NO_TAGS_HEADING: {
        id: 'TR_NFC_BACKUP_NO_TAGS_HEADING',
        defaultMessage: "Don't have wallet backup tags?",
    },
    TR_NFC_BACKUP_NO_TAGS_DESCRIPTION: {
        id: 'TR_NFC_BACKUP_NO_TAGS_DESCRIPTION',
        defaultMessage: 'You can finish your Trezor setup now and create your wallet backup later.',
    },
    TR_NFC_BACKUP_FINISH_AND_ORDER_HEADING: {
        id: 'TR_NFC_BACKUP_FINISH_AND_ORDER_HEADING',
        defaultMessage: 'Finish setup and order tags',
    },
    TR_NFC_BACKUP_FINISH_AND_ORDER_DESCRIPTION: {
        id: 'TR_NFC_BACKUP_FINISH_AND_ORDER_DESCRIPTION',
        defaultMessage:
            "Finish setting up your Trezor. You'll then be redirected to the Trezor Store to order wallet backup tags. Once they arrive, create your wallet backup.",
    },
    TR_NFC_BACKUP_ALTERNATIVE_BADGE: {
        id: 'TR_NFC_BACKUP_ALTERNATIVE_BADGE',
        defaultMessage: 'Alternative',
    },
    TR_NFC_BACKUP_WORDLIST_HEADING: {
        id: 'TR_NFC_BACKUP_WORDLIST_HEADING',
        defaultMessage: 'Create a wordlist wallet backup',
    },
    TR_NFC_BACKUP_WORDLIST_DESCRIPTION: {
        id: 'TR_NFC_BACKUP_WORDLIST_DESCRIPTION',
        defaultMessage:
            'Back up your wallet now by creating a secure wordlist wallet backup. Upgrade later to wallet backup tags for easier recovery.',
    },
    TR_NFC_BACKUP_WORDLIST_CTA: {
        id: 'TR_NFC_BACKUP_WORDLIST_CTA',
        defaultMessage: 'Continue',
    },
    DISCONNECT_DEVICE_DESCRIPTION: {
        id: 'DISCONNECT_DEVICE_DESCRIPTION',
        defaultMessage: 'Your Trezor was wiped and no longer holds any private keys.',
    },
    TR_CHANGE_HOMESCREEN: {
        id: 'TR_CHANGE_HOMESCREEN',
        defaultMessage: 'Change wallpaper',
    },
    TR_CUSTOM_HOMESCREEN: {
        id: 'TR_CUSTOM_HOMESCREEN',
        defaultMessage: 'Custom wallpaper uploaded',
    },
    IMAGE_VALIDATION_ERROR_INVALID_FORMAT_ONLY_PNG_JPG: {
        id: 'IMAGE_VALIDATION_ERROR_INVALID_FORMAT_ONLY_PNG_JPG',
        defaultMessage: 'Invalid file selected. Must be .jpg or .png',
    },
    IMAGE_VALIDATION_ERROR_INVALID_FORMAT_ONLY_JPG: {
        id: 'IMAGE_VALIDATION_ERROR_INVALID_FORMAT_ONLY_JPG',
        defaultMessage: 'Invalid file selected. Must be .jpg',
    },
    IMAGE_VALIDATION_ERROR_INVALID_DIMENSIONS: {
        id: 'IMAGE_VALIDATION_ERROR_INVALID_DIMENSIONS',
        defaultMessage: 'Invalid dimensions (Image must be {width} x {height} px)',
    },
    IMAGE_VALIDATION_ERROR_INVALID_SIZE_JPG: {
        id: 'IMAGE_VALIDATION_ERROR_INVALID_SIZE_JPG',
        defaultMessage: 'Invalid size (Image must be less than 16KB)',
    },
    IMAGE_VALIDATION_ERROR_PROGRESSIVE_JPG: {
        id: 'IMAGE_VALIDATION_ERROR_PROGRESSIVE_JPG',
        defaultMessage: "Progressive JPG image format isn't supported.",
    },
    IMAGE_VALIDATION_ERROR_UNEXPECTED_ALPHA: {
        id: 'IMAGE_VALIDATION_ERROR_UNEXPECTED_ALPHA',
        defaultMessage: 'Invalid image format. Use an image without transparency.',
    },
    IMAGE_VALIDATION_ERROR_INVALID_COLOR_COMBINATION: {
        id: 'IMAGE_VALIDATION_ERROR_INVALID_COLOR_COMBINATION',
        defaultMessage: 'Invalid image color. It can only contain black and white, not grayscale.',
    },
    TR_CONFIRM_ON_TREZOR: {
        id: 'TR_CONFIRM_ON_TREZOR',
        defaultMessage: 'Confirm on Trezor',
    },
    TR_MY_ASSETS: {
        id: 'TR_MY_ASSETS',
        defaultMessage: 'My assets',
    },
    TR_MY_ASSETS_CHANGE_VIEW: {
        defaultMessage: 'Change view',
        id: 'TR_MY_ASSETS_CHANGE_VIEW',
    },
    TR_ON: {
        id: 'TR_ON',
        defaultMessage: 'on',
    },
    TR_OFF: {
        id: 'TR_OFF',
        defaultMessage: 'Off',
    },
    TR_COULD_NOT_RETRIEVE_CHANGELOG: {
        id: 'TR_COULD_NOT_RETRIEVE_CHANGELOG',
        defaultMessage: "Couldn't open the changelog",
    },
    TR_CHANGELOG_ON_GITHUB: {
        id: 'TR_CHANGELOG_ON_GITHUB',
        defaultMessage: 'Open the changelog on GitHub',
    },
    TR_RELEASE_NOTES: {
        id: 'TR_RELEASE_NOTES',
        defaultMessage: 'Release notes',
    },
    TR_RELEASE_NOTES_VERSION: {
        id: 'TR_RELEASE_NOTES_VERSION',
        defaultMessage: 'Version',
    },
    TR_NAV_TRADE: {
        id: 'TR_NAV_TRADE',
        defaultMessage: 'Trade',
    },
    TR_NAV_BUY: {
        id: 'TR_NAV_BUY',
        defaultMessage: 'Buy',
    },
    TR_NAV_SELL: {
        id: 'TR_NAV_SELL',
        defaultMessage: 'Sell',
    },
    TR_NAV_SIGN_VERIFY: {
        id: 'TR_NAV_SIGN_VERIFY',
        defaultMessage: 'Sign & verify messages',
    },
    TR_BALANCE: {
        id: 'TR_BALANCE',
        defaultMessage: 'Balance',
    },
    TR_REWARD: {
        id: 'TR_REWARD',
        defaultMessage: 'Reward',
    },
    TR_REWARDS: {
        id: 'TR_REWARDS',
        defaultMessage: 'Rewards history',
    },
    TR_ALL_TRANSACTIONS: {
        id: 'TR_ALL_TRANSACTIONS',
        defaultMessage: 'Transactions',
    },
    TR_LOAD_OLDER_TRANSACTIONS: {
        id: 'TR_LOAD_OLDER_TRANSACTIONS',
        defaultMessage: 'Load older transactions',
    },
    TR_TOKEN: {
        id: 'TR_TOKEN',
        defaultMessage: 'Token',
    },
    TR_ISSUER: {
        id: 'TR_ISSUER',
        defaultMessage: 'Issuer',
    },
    TR_ISSUER_ADDRESS: {
        id: 'TR_ISSUER_ADDRESS',
        defaultMessage: 'Issuer address',
    },
    TR_ISSUER_ADDRESS_INVALID: {
        id: 'TR_ISSUER_ADDRESS_INVALID',
        defaultMessage: 'Invalid issuer address. Enter a valid address.',
    },
    TR_TOKENS: {
        id: 'TR_TOKENS',
        defaultMessage: 'Tokens',
    },
    TR_COLLECTIONS: {
        id: 'TR_COLLECTIONS',
        defaultMessage: 'Collections',
    },
    TR_TOKENS_EMPTY: {
        id: 'TR_TOKENS_EMPTY',
        defaultMessage: 'No tokens',
    },
    TR_NFT_EMPTY: {
        id: 'TR_NFT_EMPTY',
        defaultMessage: 'No NFT collections',
    },
    TR_TOKENS_EMPTY_CHECK_HIDDEN: {
        id: 'TR_TOKENS_EMPTY_CHECK_HIDDEN',
        defaultMessage: 'No tokens. Check hidden.',
    },
    TR_NFT_EMPTY_CHECK_HIDDEN: {
        id: 'TR_NFT_EMPTY_CHECK_HIDDEN',
        defaultMessage: 'No NFT collections found. They may be hidden.',
    },
    TR_HIDDEN_TOKENS_EMPTY: {
        id: 'TR_HIDDEN_TOKENS_EMPTY',
        defaultMessage: 'No hidden tokens',
    },
    TR_HIDDEN_NFT_EMPTY: {
        id: 'TR_HIDDEN_NFT_EMPTY',
        defaultMessage: "You don't have any hidden NFT collections.",
    },
    TR_ADD_TOKEN_TITLE: {
        id: 'TR_ADD_TOKEN_TITLE',
        defaultMessage: 'Add ERC-20 token',
    },
    TR_ADD_TOKEN_LABEL: {
        id: 'TR_ADD_TOKEN_LABEL',
        defaultMessage: 'Token address',
    },
    TR_ADD_TOKEN_SUBMIT: {
        id: 'TR_ADD_TOKEN_SUBMIT',
        defaultMessage: 'Add token',
    },
    TR_ADD_TOKEN_ADDRESS_NOT_VALID: {
        id: 'TR_ADD_TOKEN_ADDRESS_NOT_VALID',
        defaultMessage: 'Invalid address',
    },
    TR_ADD_TOKEN_TOKEN_NOT_VALID: {
        id: 'TR_ADD_TOKEN_TOKEN_NOT_VALID',
        defaultMessage: "This doesn't look like a valid token",
    },
    TR_ADD_TOKEN_ADDRESS_DUPLICATE: {
        id: 'TR_ADD_TOKEN_ADDRESS_DUPLICATE',
        defaultMessage: 'Token address is already activated',
    },
    TR_ADD_TOKEN_TOAST_SUCCESS: {
        id: 'TR_ADD_TOKEN_TOAST_SUCCESS',
        defaultMessage: 'Token added',
    },
    TR_ADD_TOKEN_TOAST_ERROR: {
        id: 'TR_ADD_TOKEN_TOAST_ERROR',
        defaultMessage: 'Failed to add token: {error}',
    },
    TR_ACTIVATE_TOKEN_TOAST_SUCCESS: {
        id: 'TR_ACTIVATE_TOKEN_TOAST_SUCCESS',
        defaultMessage: 'Token activated',
    },
    TR_ACTIVATE_TOKEN_TOAST_ERROR: {
        id: 'TR_ACTIVATE_TOKEN_TOAST_ERROR',
        defaultMessage: 'Failed to activate token: {error}',
    },
    TR_DEACTIVATE_TOKEN_TOAST_SUCCESS: {
        id: 'TR_DEACTIVATE_TOKEN_TOAST_SUCCESS',
        defaultMessage: 'Token deactivated',
    },
    TR_DEACTIVATE_TOKEN_TOAST_ERROR: {
        id: 'TR_DEACTIVATE_TOKEN_TOAST_ERROR',
        defaultMessage: 'Failed to deactivate token: {error}',
    },
    TR_TO_ADD_NEW_ACCOUNT_WAIT_FOR_DISCOVERY: {
        id: 'TR_TO_ADD_NEW_ACCOUNT_WAIT_FOR_DISCOVERY',
        defaultMessage: 'Loading accounts. Wait before adding another.',
    },
    RECIPIENT_ADDRESS: {
        defaultMessage: 'Address',
        id: 'RECIPIENT_ADDRESS',
    },
    RECIPIENT_ADDRESS_OR_ENS: {
        defaultMessage: 'Address or ENS',
        id: 'RECIPIENT_ADDRESS_OR_ENS',
    },
    RECIPIENT_ADD: {
        id: 'RECIPIENT_ADD',
        defaultMessage: 'Add recipient',
    },
    RECIPIENT_IS_NOT_SET: {
        defaultMessage: "Address isn't set",
        id: 'RECIPIENT_IS_NOT_SET',
    },
    RECIPIENT_IS_NOT_VALID: {
        defaultMessage: "Address isn't valid",
        id: 'RECIPIENT_IS_NOT_VALID',
    },
    TR_UNSUPPORTED_ADDRESS_FORMAT: {
        defaultMessage: 'Unsupported address format.',
        id: 'TR_UNSUPPORTED_ADDRESS_FORMAT',
    },
    TR_CONVERTED_TO_LOWERCASE: {
        defaultMessage: 'Converted to lowercase',
        id: 'TR_CONVERTED_TO_LOWERCASE',
    },
    TR_CONVERTED_HEX_PREFIX_TO_LOWERCASE: {
        defaultMessage: 'Converted the 0X prefix to 0x',
        id: 'TR_CONVERTED_HEX_PREFIX_TO_LOWERCASE',
    },
    TR_ADDED_BITCOINCASH_PREFIX: {
        defaultMessage:
            "We've added the prefix bitcoincash: to match the correct format.\nConfirm that this is a valid Bitcoin Cash (BCH) address.",
        id: 'TR_ADDED_BITCOINCASH_PREFIX',
    },
    TR_CONVERT_TO_CHECKSUM_ADDRESS: {
        defaultMessage: 'Convert to checksum',
        id: 'TR_CONVERT_TO_CHECKSUM_ADDRESS',
    },
    TR_SOL_ADDRESS_IS_ASSOCIATED_ACCOUNT: {
        defaultMessage:
            "You're sending funds to an associated account, such as a token or staking account.",
        id: 'TR_SOL_ADDRESS_IS_ASSOCIATED_ACCOUNT',
    },
    RECIPIENT_CANNOT_SEND_TO_MYSELF: {
        defaultMessage: "Can't send to myself",
        id: 'RECIPIENT_CANNOT_SEND_TO_MYSELF',
    },
    AMOUNT: {
        defaultMessage: 'Amount',
        id: 'AMOUNT',
    },
    AMOUNT_SEND_MAX: {
        id: 'AMOUNT_SEND_MAX',
        defaultMessage: 'Send max',
    },
    AMOUNT_IS_NOT_ENOUGH: {
        defaultMessage: "You don't have enough funds.",
        id: 'AMOUNT_IS_NOT_ENOUGH',
    },
    AMOUNT_EXCEEDS_MAX: {
        defaultMessage: 'Amount exceeds the maximum allowed value of {maxAmount}.',
        id: 'AMOUNT_EXCEEDS_MAX',
    },
    AMOUNT_IS_NOT_IN_RANGE_DECIMALS: {
        defaultMessage: 'Maximum {decimals} decimals allowed',
        id: 'AMOUNT_IS_NOT_IN_RANGE_DECIMALS',
    },
    AMOUNT_IS_NOT_INTEGER: {
        defaultMessage: 'Enter a whole number',
        id: 'AMOUNT_IS_NOT_INTEGER',
    },
    AMOUNT_IS_NOT_SET: {
        defaultMessage: "Amount isn't set",
        id: 'AMOUNT_IS_NOT_SET',
    },
    AMOUNT_IS_TOO_LOW: {
        defaultMessage: 'Amount is too low',
        id: 'AMOUNT_IS_TOO_LOW',
    },
    AMOUNT_IS_BELOW_DUST: {
        defaultMessage: 'Amount must be at least {dust}',
        id: 'AMOUNT_IS_BELOW_DUST',
    },
    AMOUNT_IS_MORE_THAN_RESERVE: {
        defaultMessage:
            'Amount is above the required unspendable reserve ({reserve} {displaySymbol})',
        id: 'AMOUNT_IS_MORE_THAN_RESERVE',
    },
    AMOUNT_IS_LESS_THAN_RESERVE: {
        defaultMessage:
            'Recipient account requires minimum reserve {reserve} {displaySymbol} to activate',
        id: 'AMOUNT_IS_LESS_THAN_RESERVE',
    },
    AMOUNT_NOT_ENOUGH_CURRENCY_FEE: {
        defaultMessage: 'Insufficient {networkDisplaySymbol} to cover the transaction fee.',
        id: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
    },
    AMOUNT_NOT_ENOUGH_CURRENCY_FEE_WITH_ETH_AMOUNT: {
        defaultMessage:
            'Insufficient {networkDisplaySymbol} to cover the transaction fee ({feeAmount} {networkDisplaySymbol}).',
        id: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE_WITH_ETH_AMOUNT',
    },
    AMOUNT_EXCEEDS_NETWORK_RESERVE: {
        defaultMessage: 'Not enough funds remaining after reserving network fees',
        id: 'AMOUNT_EXCEEDS_NETWORK_RESERVE',
    },
    REMAINING_BALANCE_LESS_THAN_RENT: {
        defaultMessage:
            'After sending this amount, your account will have {remainingSolBalance} SOL remaining. A non-empty account must maintain a balance of more than {rent} SOL.',
        id: 'REMAINING_BALANCE_LESS_THAN_RENT',
    },
    TR_STAKE_TX_PREPARATION_FAILED: {
        id: 'TR_STAKE_TX_PREPARATION_FAILED',
        defaultMessage:
            'The transaction could not be prepared. Make sure the account is up to date and try again.',
    },
    TR_STAKE_SOL_STAKED_BALANCE_CHANGED: {
        id: 'TR_STAKE_SOL_STAKED_BALANCE_CHANGED',
        defaultMessage: 'Your staked balance has changed. Check the updated amount and try again.',
    },
    TR_STAKE_SOL_FEE_ESTIMATE_INVALID: {
        id: 'TR_STAKE_SOL_FEE_ESTIMATE_INVALID',
        defaultMessage: 'The network fee estimate is invalid. Try again.',
    },
    TR_STAKE_SOL_NOTHING_TO_CLAIM: {
        id: 'TR_STAKE_SOL_NOTHING_TO_CLAIM',
        defaultMessage:
            'No SOL is currently available to claim. Your staking balance may have changed.',
    },
    OP_RETURN: {
        id: 'OP_RETURN',
        defaultMessage: 'Hexadecimal message (OP_RETURN)',
    },
    OP_RETURN_TOOLTIP: {
        id: 'OP_RETURN_TOOLTIP',
        defaultMessage: 'Use OP_RETURN to embed custom data directly into a transaction.',
    },
    OP_RETURN_ADD: {
        id: 'OP_RETURN_ADD',
        defaultMessage: 'Attach message',
    },
    OP_RETURN_HUMAN: {
        id: 'OP_RETURN_HUMAN',
        defaultMessage: 'Human-readable',
    },
    OP_RETURN_HEX: {
        id: 'OP_RETURN_HEX',
        defaultMessage: 'Hexadecimal',
    },
    RBF: {
        id: 'RBF',
        defaultMessage: 'RBF',
    },
    LOCKTIME_ADD: {
        id: 'LOCKTIME_ADD',
        defaultMessage: 'Add Locktime',
    },
    LOCKTIME_ADD_TOOLTIP: {
        id: 'LOCKTIME_ADD_TOOLTIP',
        defaultMessage: 'Locktime sets the earliest time a transaction can be mined into a block.',
    },
    LOCKTIME_DESCRIPTION: {
        id: 'LOCKTIME_DESCRIPTION',
        defaultMessage: "The transaction can't be broadcast until:",
    },
    LOCKTIME_CURRENT_UTC: {
        id: 'LOCKTIME_CURRENT_UTC',
        defaultMessage: 'Current UTC date and time: {datetime}',
    },
    LOCKTIME_CURRENT_BLOCKHEIGHT: {
        id: 'LOCKTIME_CURRENT_BLOCKHEIGHT',
        defaultMessage: 'Current block height: {blockheight}',
    },
    LOCKTIME_IS_NOT_SET: {
        id: 'LOCKTIME_IS_NOT_SET',
        defaultMessage: "Locktime isn't set",
    },
    LOCKTIME_IS_NOT_INTEGER: {
        id: 'LOCKTIME_IS_NOT_INTEGER',
        defaultMessage: "Locktime isn't an integer",
    },
    LOCKTIME_IS_TOO_LOW: {
        id: 'LOCKTIME_IS_TOO_LOW',
        defaultMessage: 'Locktime is too low',
    },
    LOCKTIME_IS_TOO_BIG: {
        id: 'LOCKTIME_IS_TOO_BIG',
        defaultMessage: 'Locktime is too big',
    },
    LOCKTIME_INVALID_DATETIME: {
        id: 'LOCKTIME_INVALID_DATETIME',
        defaultMessage: 'Invalid format. Use DD/MM/YYYY HH:MM:SS.',
    },
    LOCKTIME_BLOCKHEIGHT: {
        id: 'LOCKTIME_BLOCKHEIGHT',
        description: 'Used in reviewTransaction modal, locktime < 500000000',
        defaultMessage: 'Locktime blockheight',
    },
    LOCKTIME_TIMESTAMP: {
        id: 'LOCKTIME_TIMESTAMP',
        description: 'Used in reviewTransaction modal, locktime >= 500000000',
        defaultMessage: 'Locktime timestamp',
    },
    DESTINATION_TAG: {
        defaultMessage: 'Memo/Destination tag',
        id: 'DESTINATION_TAG',
    },
    DESTINATION_TAG_SHORT: {
        defaultMessage: 'Memo/Destination tag',
        id: 'DESTINATION_TAG_SHORT',
    },
    DESTINATION_TAG_SWITCH: {
        defaultMessage: 'Add Memo/Destination tag',
        id: 'DESTINATION_TAG_SWITCH',
    },
    DESTINATION_TAG_GUIDE_LINK: {
        defaultMessage: 'What is this?',
        id: 'DESTINATION_TAG_GUIDE_LINK',
    },
    DESTINATION_TAG_NOTE: {
        defaultMessage:
            'Online exchanges require this to identify your account. Get your memo/destination tag from your online exchange.',
        id: 'DESTINATION_TAG_NOTE',
    },
    DESTINATION_TAG_BANNER_SEND: {
        defaultMessage:
            'Online exchanges require this to identify your account. Get your memo/destination tag from your {networkName} account on your online exchange.',
        id: 'DESTINATION_TAG_BANNER_SEND',
    },
    DESTINATION_TAG_BANNER_RECEIVE: {
        defaultMessage:
            "Trezor doesn't require a memo or destination tag to receive {displaySymbol}. Enter any value in the memo/destination tag field to complete your transfer. <a>Learn more</a>",
        id: 'DESTINATION_TAG_BANNER_RECEIVE',
    },
    DESTINATION_TAG_NOT_SET: {
        defaultMessage: "Memo/Destination tag isn't set",
        id: 'DESTINATION_TAG_NOT_SET',
    },
    DESTINATION_TAG_IS_NOT_VALID: {
        defaultMessage: "Memo/Destination tag isn't valid",
        id: 'DESTINATION_TAG_IS_NOT_VALID',
    },
    DESTINATION_TAG_IS_NOT_NUMBER: {
        defaultMessage: "Memo/Destination tag isn't a number",
        id: 'DESTINATION_TAG_IS_NOT_NUMBER',
    },
    TIME_BOUNDS: {
        id: 'TIME_BOUNDS',
        description: 'Used in reviewTransaction modal',
        defaultMessage: 'TimeBounds',
    },
    TIME_BOUNDS_IS_NOT_SET: {
        id: 'TIME_BOUNDS_IS_NOT_SET',
        defaultMessage: 'No restriction',
    },
    DATA: {
        id: 'DATA',
        defaultMessage: 'Data',
    },
    DATA_ADD: {
        id: 'DATA_ADD',
        defaultMessage: 'Add data',
    },
    DATA_ADD_TOOLTIP: {
        id: 'DATA_ADD_TOOLTIP',
        defaultMessage: 'Attach custom calldata for a contract call.',
    },
    DATA_NOT_SET: {
        defaultMessage: 'Data not set',
        id: 'DATA_NOT_SET',
    },
    DATA_NOT_VALID_HEX: {
        defaultMessage: 'Not a valid hex',
        id: 'DATA_NOT_VALID_HEX',
    },
    DATA_HEX_TOO_BIG: {
        defaultMessage: 'Data limit exceeded',
        id: 'DATA_HEX_TOO_BIG',
    },
    RAW_TX_NOT_SET: {
        defaultMessage: 'Transaction not set',
        id: 'RAW_TX_NOT_SET',
    },
    TOTAL_SENT: {
        id: 'TOTAL_SENT',
        defaultMessage: 'Total',
    },
    INCLUDING_FEE: {
        id: 'INCLUDING_FEE',
        defaultMessage: 'Including fee',
    },
    INCLUDING_FEE_AND_RENT: {
        id: 'INCLUDING_FEE_AND_RENT',
        defaultMessage: 'Including fee & rent',
    },
    SEND_TRANSACTION: {
        id: 'SEND_TRANSACTION',
        description: 'Sign and send button used in Review modal',
        defaultMessage: 'Send',
    },
    REVIEW_AND_SEND_TRANSACTION: {
        id: 'REVIEW_AND_SEND_TRANSACTION',
        description: 'Sign and send button used in send form',
        defaultMessage: 'Review & send',
    },
    SEND_RAW: {
        id: 'SEND_RAW',
        description: 'item in dropdown menu',
        defaultMessage: 'Send raw',
    },
    RAW_TRANSACTION: {
        id: 'RAW_TRANSACTION',
        defaultMessage: 'Raw transaction',
    },
    SEND_RAW_TRANSACTION_TOOLTIP: {
        id: 'SEND_RAW_TRANSACTION_TOOLTIP',
        defaultMessage: 'Input the raw data for your transaction yourself.',
    },
    SIGN_TRANSACTION: {
        id: 'SIGN_TRANSACTION',
        description: 'Sign without sending button',
        defaultMessage: 'Sign',
    },
    COPY_TRANSACTION_TO_CLIPBOARD: {
        id: 'COPY_TRANSACTION_TO_CLIPBOARD',
        description: 'used in review modal',
        defaultMessage: 'Copy raw transaction',
    },
    DOWNLOAD_TRANSACTION: {
        id: 'DOWNLOAD_TRANSACTION',
        description: 'used in review modal',
        defaultMessage: 'Download as .txt',
    },
    FEE: {
        defaultMessage: 'Fee',
        description: 'Label in Send form',
        id: 'FEE',
    },
    MAX_FEE: {
        defaultMessage: 'Maximum fee',
        description: 'Label in Send form for Ethereum network type',
        id: 'MAX_FEE',
    },
    NETWORK_FEE: {
        defaultMessage: 'Network fee',
        id: 'NETWORK_FEE',
    },
    TO_BE_CALCULATED: {
        defaultMessage: 'To be calculated',
        description: 'Placeholder for (maximum) fee when it could not have been calculated yet',
        id: 'TO_BE_CALCULATED',
    },
    EXPECTED_FEE: {
        defaultMessage: 'Expected fee',
        description: 'Label in Send form for Solana network type',
        id: 'EXPECTED_FEE',
    },
    FEE_LEVEL_STANDARD: {
        defaultMessage: 'Select standard fee',
        description: 'A button to switch to standard, pre-defined network fee',
        id: 'FEE_LEVEL_STANDARD',
    },
    FEE_LEVEL_ADVANCED: {
        defaultMessage: 'Customize fee',
        description: 'A button to enable custom network fee inputs',
        id: 'FEE_LEVEL_ADVANCED',
    },
    FEE_LEVEL_HIGH: {
        defaultMessage: 'High',
        id: 'FEE_LEVEL_HIGH',
    },
    FEE_LEVEL_NORMAL: {
        defaultMessage: 'Normal',
        id: 'FEE_LEVEL_NORMAL',
    },
    FEE_LEVEL_LOW: {
        defaultMessage: 'Low',
        id: 'FEE_LEVEL_LOW',
    },
    TR_MAX_PRIORITY_FEE_PER_GAS: {
        defaultMessage: 'Max priority fee',
        id: 'TR_MAX_PRIORITY_FEE_PER_GAS',
    },
    TR_MAX_FEE_PER_GAS: {
        defaultMessage: 'Max fee per gas',
        id: 'TR_MAX_FEE_PER_GAS',
    },
    TR_BLOCK_BASE_FEE: {
        defaultMessage: 'Block base fee',
        id: 'TR_BLOCK_BASE_FEE',
    },
    TR_BASE_FEE: {
        defaultMessage: 'Base fee',
        id: 'TR_BASE_FEE',
    },
    CUSTOM_FEE_IS_NOT_SET: {
        defaultMessage:
            'Enter the fee rate you want to spend in order to complete this transaction.',
        id: 'CUSTOM_FEE_IS_NOT_SET',
    },
    CUSTOM_FEE_IS_NOT_INTEGER: {
        defaultMessage: 'Enter a whole number',
        id: 'CUSTOM_FEE_IS_NOT_INTEGER',
    },
    CUSTOM_FEE_NOT_IN_RANGE: {
        defaultMessage: 'Enter a fee between {minFee} and {maxFee}',
        id: 'CUSTOM_FEE_NOT_IN_RANGE',
    },
    CUSTOM_PRIORITY_HIGHER_THAN_MAX: {
        defaultMessage: "Max priority fee per gas can't be higher than Max fee per gas",
        id: 'CUSTOM_PRIORITY_HIGHER_THAN_MAX',
    },
    CUSTOM_MAX_PRIORITY_FEE_NOT_IN_RANGE: {
        defaultMessage: 'Max priority fee per gas must be at least {minPriorityFee}',
        id: 'CUSTOM_MAX_PRIORITY_FEE_NOT_IN_RANGE',
    },
    CUSTOM_MAX_LOWER_THAN_PRIORITY: {
        defaultMessage: "Max fee per gas can't be lower than Max priority fee per gas",
        id: 'CUSTOM_MAX_LOWER_THAN_PRIORITY',
    },
    CUSTOM_FEE_LIMIT_BELOW_RECOMMENDED: {
        defaultMessage: 'Gas limit too low',
        id: 'CUSTOM_FEE_LIMIT_BELOW_RECOMMENDED',
    },
    CUSTOM_FEE_USE_RECOMMENDED: {
        defaultMessage: 'Use recommended',
        id: 'CUSTOM_FEE_USE_RECOMMENDED',
    },
    BROADCAST: {
        id: 'BROADCAST',
        defaultMessage: 'Broadcast',
    },
    EVM_NONCE_EDIT: {
        id: 'EVM_NONCE_EDIT',
        defaultMessage: 'Edit nonce',
    },
    IMPORT_CSV: {
        id: 'IMPORT_CSV',
        description: 'item in dropdown menu',
        defaultMessage: 'Import',
    },
    TR_COIN_CONTROL: {
        id: 'TR_COIN_CONTROL',
        defaultMessage: 'Coin control',
    },
    TR_COIN_CONTROL_TOOLTIP: {
        id: 'TR_COIN_CONTROL_TOOLTIP',
        defaultMessage:
            'Coin control enables manual selection of UTXOs to be used as inputs for a transaction.',
        description: 'Tooltip on coin control button in send form.',
    },
    TR_SELECTED: {
        id: 'TR_SELECTED',
        defaultMessage: '{amount} selected',
        description: 'Number of list items selected',
    },
    TR_COLLECTION_NAME_OF_TOKEN_ID: {
        id: 'TR_COLLECTION_NAME_OF_TOKEN_ID',
        defaultMessage: '{tokenValue}x {collectionName} of Token ID:',
    },
    TR_NOT_ENOUGH_SELECTED: {
        id: 'TR_NOT_ENOUGH_SELECTED',
        defaultMessage: "You don't have enough funds selected.",
        description: 'Error message for amount field in send form when coin control is on',
    },
    TR_MISSING_TO_INPUT: {
        id: 'TR_MISSING_TO_INPUT',
        defaultMessage: '{amount} missing from your input (excluding fee)',
        description: 'Info in Coin control section',
    },
    TR_MISSING_TO_FEE: {
        id: 'TR_MISSING_TO_FEE',
        defaultMessage: "You don't have enough funds selected to cover the fee.",
        description: 'Info in Coin control section',
    },
    TR_NO_SPENDABLE_UTXOS: {
        id: 'TR_NO_SPENDABLE_UTXOS',
        defaultMessage: 'There are no spendable UTXOs in your account.',
        description: 'Message showing in Coin control section',
    },
    TR_LARGEST_FIRST: {
        id: 'TR_LARGEST_FIRST',
        defaultMessage: 'Largest first',
    },
    TR_SMALLEST_FIRST: {
        id: 'TR_SMALLEST_FIRST',
        defaultMessage: 'Smallest first',
    },
    TR_OLDEST_FIRST: {
        id: 'TR_OLDEST_FIRST',
        defaultMessage: 'Oldest first',
    },
    TR_NEWEST_FIRST: {
        id: 'TR_NEWEST_FIRST',
        defaultMessage: 'Newest first',
    },
    TR_LOADING_TAKES_LONGER_THAN_EXPECTED: {
        id: 'TR_LOADING_TAKES_LONGER_THAN_EXPECTED',
        defaultMessage: 'Loading is taking longer than expected.',
    },
    TR_LOADING_WAITING_FOR_BACKENDS: {
        id: 'TR_LOADING_WAITING_FOR_BACKENDS',
        defaultMessage: 'Waiting for: {backends}',
    },
    TR_LOADING_TRANSACTION_DETAILS: {
        id: 'TR_LOADING_TRANSACTION_DETAILS',
        defaultMessage: 'Loading transaction details...',
        description: 'Tooltip over a spinner icon in Coin control section',
    },
    TR_AMOUNT_TOO_SMALL_FOR_COINJOIN: {
        id: 'TR_AMOUNT_TOO_SMALL_FOR_COINJOIN',
        defaultMessage: 'Not suitable for coinjoin - amount too small',
        description: 'Tooltip over an icon in Coin control section',
    },
    TR_AMOUNT_TOO_BIG_FOR_COINJOIN: {
        id: 'TR_AMOUNT_TOO_BIG_FOR_COINJOIN',
        defaultMessage: 'Not suitable for coinjoin - amount too high',
        description: 'Tooltip over an icon in Coin control section',
    },
    TR_UTXO_REGISTERED_IN_COINJOIN: {
        id: 'TR_UTXO_REGISTERED_IN_COINJOIN',
        defaultMessage: 'Registered in coinjoin',
        description: 'Tooltip over an icon in Coin control section',
    },
    TR_UTXO_SHORT_BANNED_IN_COINJOIN: {
        id: 'TR_UTXO_SHORT_BANNED_IN_COINJOIN',
        defaultMessage: 'Temporarily banned from coinjoin',
        description: 'Tooltip over an icon in Coin control section',
    },
    TR_UTXO_LONG_BANNED_IN_COINJOIN: {
        id: 'TR_UTXO_LONG_BANNED_IN_COINJOIN',
        defaultMessage: 'Rejected by coordinator',
        description: 'Tooltip over an icon in Coin control section',
    },
    TR_UTXO_NOT_MATURED_COINBASE: {
        id: 'TR_UTXO_NOT_MATURED_COINBASE',
        defaultMessage:
            'A coinbase transaction requires at least {confirmations} confirmations before it can be spent.',
    },
    TR_CHANGE_ADDRESS_TOOLTIP: {
        id: 'TR_CHANGE_ADDRESS_TOOLTIP',
        defaultMessage: 'This is a change address created from a previous send.',
        description: 'Tooltip over an icon in Coin control section',
    },
    TR_ACCOUNT_TOKENS_COUNT: {
        id: 'TR_ACCOUNT_TOKENS_COUNT',
        defaultMessage: '{count, plural, one {+{count} token} other {+{count} tokens}}',
    },
    TR_OWN_ADDRESS_TOOLTIP: {
        id: 'TR_OWN_ADDRESS_TOOLTIP',
        defaultMessage: 'This is your address.',
    },
    TR_CHANGE_OUTPUT_TOOLTIP: {
        id: 'TR_CHANGE_OUTPUT_TOOLTIP',
        defaultMessage:
            'A change address of this account. The remainder of a send transaction normally returns here.',
    },
    TR_IN_PENDING_TRANSACTION: {
        id: 'TR_IN_PENDING_TRANSACTION',
        defaultMessage: 'In pending transaction',
        description: 'Tooltip over an icon in Coin control section',
    },
    TR_PRIVATE_DESCRIPTION: {
        id: 'TR_PRIVATE_DESCRIPTION',
        defaultMessage: 'Privacy at least {targetAnonymity}',
        description: 'Sub-heading in Coin control section',
    },
    TR_NOT_PRIVATE_DESCRIPTION: {
        id: 'TR_NOT_PRIVATE_DESCRIPTION',
        defaultMessage: 'Privacy below {targetAnonymity}',
        description: 'Sub-heading in Coin control section',
    },
    TR_DUST: {
        id: 'TR_DUST',
        defaultMessage: 'Unspendable outputs (dust)',
        description: 'Heading in Coin control section',
    },
    TR_DUST_DESCRIPTION: {
        id: 'TR_DUST_DESCRIPTION',
        defaultMessage: 'These outputs are likely smaller than the fee required to spend them.',
        description: 'Sub-heading in Coin control section',
    },
    TR_SEARCH_UTXOS: {
        id: 'TR_SEARCH_UTXOS',
        defaultMessage: 'Search for a specific address, transaction ID, or label',
    },
    TR_CONNECTED_TO_PROVIDER: {
        defaultMessage: 'Connected to {provider} as {user}',
        id: 'TR_CONNECTED_TO_PROVIDER',
    },
    TR_CONNECTED_TO_PROVIDER_LOCALLY: {
        defaultMessage: 'Labels saved locally',
        id: 'TR_CONNECTED_TO_PROVIDER_LOCALLY',
    },
    TR_YOUR_LABELING_IS_SYNCED: {
        defaultMessage:
            'Your labels are synced with a cloud storage provider. Your data is safe, as only your Trezor can decrypt it.',
        id: 'TR_YOUR_LABELING_IS_SYNCED',
    },
    TR_YOUR_LABELING_IS_SYNCED_LOCALLY: {
        defaultMessage: 'Your labels are saved locally on your machine.',
        id: 'TR_YOUR_LABELING_IS_SYNCED_LOCALLY',
    },
    TR_LABELING_NOT_SYNCED: {
        defaultMessage: 'Labels not synced',
        id: 'TR_LABELING_NOT_SYNCED',
    },
    TR_LABELING_SYNCED_THROUGH_TREZOR_SERVERS: {
        defaultMessage: 'Label server — Trezor',
        id: 'TR_LABELING_SYNCED_THROUGH_TREZOR_SERVERS',
    },
    TR_LABELING_SERVERS_DESCRIPTION: {
        defaultMessage:
            'Sync your labels via Trezor servers by default. Connect to a custom server for more privacy and control.',
        id: 'TR_LABELING_SERVERS_DESCRIPTION',
    },
    TR_LABELING_SYNCED_THROUGH_CUSTOM_SERVER: {
        defaultMessage: 'Label server — Custom',
        id: 'TR_LABELING_SYNCED_THROUGH_CUSTOM_SERVER',
    },
    TR_LABELING_SERVERS_CHANGE: {
        defaultMessage: 'Change',
        id: 'TR_LABELING_SERVERS_CHANGE',
    },
    TR_LEGACY_LABELING_TURN_ON_SUITE_SYNC_BANNER_DESCRIPTION: {
        defaultMessage:
            'Keep your wallet, account, and transaction labels consistent on all your devices.',
        id: 'TR_LEGACY_LABELING_TURN_ON_SUITE_SYNC_BANNER_DESCRIPTION',
    },
    TR_LABELING_MIGRATION_TITLE: {
        defaultMessage: 'Migrate legacy labels to Suite Sync',
        id: 'TR_LABELING_MIGRATION_TITLE',
    },
    TR_LABELING_MIGRATION_DESCRIPTION: {
        defaultMessage:
            'Select a legacy labeling provider and import labels from a selected wallet. Existing Suite Sync labels stay unchanged.',
        id: 'TR_LABELING_MIGRATION_DESCRIPTION',
    },
    TR_LABELING_MIGRATION_MODAL_HEADING: {
        defaultMessage: 'Migrate legacy labels',
        id: 'TR_LABELING_MIGRATION_MODAL_HEADING',
    },
    TR_LABELING_MIGRATION_MODAL_DESCRIPTION: {
        defaultMessage:
            'Select where your legacy labels are stored. Only missing labels are copied to Suite Sync.',
        id: 'TR_LABELING_MIGRATION_MODAL_DESCRIPTION',
    },
    TR_LABELING_MIGRATION_SUCCESS: {
        defaultMessage: '{added} labels migrated successfully, {skipped} skipped',
        id: 'TR_LABELING_MIGRATION_SUCCESS',
    },
    TR_TO_MAKE_YOUR_LABELS_PERSISTENT: {
        defaultMessage:
            'To make your labels consistent and available on different devices, connect to a cloud storage provider.',
        id: 'TR_TO_MAKE_YOUR_LABELS_PERSISTENT',
    },
    TR_DROPBOX: {
        defaultMessage: 'Dropbox',
        id: 'TR_DROPBOX',
        description:
            'Name of cloud provider. Intended to be translated only in languages that do not use latin script',
    },
    TR_GOOGLE_DRIVE: {
        defaultMessage: 'Google Drive',
        id: 'TR_GOOGLE_DRIVE',
        description:
            'Name of cloud provider. Intended to be translated only in languages that do not use latin script',
    },
    TR_LOCAL_FILE_SYSTEM: {
        defaultMessage: 'Local file system',
        id: 'TR_LOCAL_FILE_SYSTEM',
    },
    METADATA_MODAL_HEADING: {
        defaultMessage: 'Save labels',
        id: 'METADATA_MODAL_HEADING',
    },
    METADATA_MODAL_DESCRIPTION: {
        defaultMessage: 'Select how to sync your labels. Your data is encrypted by Trezor.',
        id: 'METADATA_MODAL_DESCRIPTION',
    },
    FIRMWARE_NEEDS_UPGRADE_FOR_SUITE_SYNC: {
        id: 'FIRMWARE_NEEDS_UPGRADE_FOR_SUITE_SYNC',
        defaultMessage: "Upgrade your Trezor's firmware to use Suite Sync.",
    },
    FIRMWARE_UNSUPPORTED_DEVICE_SUITE_SYNC: {
        id: 'FIRMWARE_UNSUPPORTED_DEVICE_SUITE_SYNC',
        defaultMessage: 'Suite Sync supports Trezor Safe 3, 5, and 7 devices.',
    },
    TR_DISABLED_SWITCH_TOOLTIP: {
        id: 'TR_DISABLED_SWITCH_TOOLTIP',
        defaultMessage: 'Connect & unlock device to change',
    },
    TR_UPDATE_FIRMWARE_HOMESCREEN_TOOLTIP: {
        id: 'TR_UPDATE_FIRMWARE_HOMESCREEN_TOOLTIP',
        defaultMessage: 'Update your firmware to change your wallpaper',
    },
    TR_FIRMWARE_LANGUAGE_CHANGED: {
        id: 'TR_FIRMWARE_LANGUAGE_CHANGED',
        defaultMessage: 'Device language changed successfully',
    },
    TR_FIRMWARE_LANGUAGE_FETCH_ERROR: {
        id: 'TR_FIRMWARE_LANGUAGE_FETCH_ERROR',
        defaultMessage: 'Translation download failed',
    },
    TR_LABELING_FEATURE_ALLOWS: {
        id: 'TR_LABELING_FEATURE_ALLOWS',
        defaultMessage: 'Name your wallets, personalize accounts, and label transactions.',
    },
    TR_LABELING_ENABLED: {
        id: 'TR_LABELING_ENABLED',
        defaultMessage: 'Labeling',
    },
    SETTINGS_BACKEND_SETTINGS_CUSTOM_GAP_LIMIT: {
        id: 'SETTINGS_BACKEND_SETTINGS_CUSTOM_GAP_LIMIT',
        defaultMessage: 'Custom gap limit',
    },
    SETTINGS_BACKEND_SETTINGS_DESCRIPTION: {
        id: 'SETTINGS_BACKEND_SETTINGS_DESCRIPTION',
        defaultMessage:
            'Connect to a trusted server to securely load your account data. Personalize your experience with a custom backend or another blockchain explorer.',
    },
    SETTINGS_ADV_COIN_URL_INPUT_PLACEHOLDER: {
        id: 'SETTINGS_ADV_COIN_URL_INPUT_PLACEHOLDER',
        defaultMessage: 'e.g. {url}',
    },
    TR_ADD_NEW_BLOCKBOOK_BACKEND: {
        id: 'TR_ADD_NEW_BLOCKBOOK_BACKEND',
        defaultMessage: 'Add new',
    },
    TR_CUSTOM_BACKEND: {
        id: 'TR_CUSTOM_BACKEND',
        defaultMessage: 'Custom backend',
    },
    TR_MORE: {
        id: 'TR_MORE',
        defaultMessage: 'more',
    },
    TR_REPRESENTATIVE_ASSETS_ON_NETWORK: {
        id: 'TR_REPRESENTATIVE_ASSETS_ON_NETWORK',
        defaultMessage: 'Representative assets on this network',
    },
    TR_BACKEND_DEFAULT_SERVERS: {
        id: 'TR_BACKEND_DEFAULT_SERVERS',
        defaultMessage: 'Trezor (default)',
    },
    TR_BACKEND_CUSTOM_RPC: {
        id: 'TR_BACKEND_CUSTOM_RPC',
        defaultMessage: 'Custom RPC',
    },
    TR_BACKEND_CUSTOM_SERVERS: {
        id: 'TR_BACKEND_CUSTOM_SERVERS',
        defaultMessage: 'Custom {type} server',
    },
    TR_BACKENDS: {
        id: 'TR_BACKENDS',
        defaultMessage: 'backend',
    },
    TR_CUSTOM_BACKEND_UNREACHABLE: {
        id: 'TR_CUSTOM_BACKEND_UNREACHABLE',
        defaultMessage: "Can't connect to your custom server",
    },
    TR_CUSTOM_BACKEND_UNREACHABLE_DESCRIPTION: {
        id: 'TR_CUSTOM_BACKEND_UNREACHABLE_DESCRIPTION',
        defaultMessage: 'Check the server address, or switch back to the default Trezor servers.',
    },
    TR_CUSTOM_BACKEND_INVALID_URL: {
        id: 'TR_CUSTOM_BACKEND_INVALID_URL',
        defaultMessage: 'Invalid URL',
    },
    TR_CUSTOM_BACKEND_BACKEND_ALREADY_ADDED: {
        id: 'TR_CUSTOM_BACKEND_BACKEND_ALREADY_ADDED',
        defaultMessage: 'The backend is already added',
    },
    TR_CUSTOM_BACKEND_CONNECTION_ERROR: {
        id: 'TR_CUSTOM_BACKEND_CONNECTION_ERROR',
        defaultMessage: "Couldn't connect to {url}",
    },
    TR_CUSTOM_BACKEND_CHAIN_MISMATCH: {
        id: 'TR_CUSTOM_BACKEND_CHAIN_MISMATCH',
        defaultMessage: 'Chain ID mismatch for {url}: expected {expected}, but got {actual}',
    },
    TR_CUSTOM_BACKEND_VALIDATION_ERROR: {
        id: 'TR_CUSTOM_BACKEND_VALIDATION_ERROR',
        defaultMessage: 'Failed to validate {url}',
    },
    TR_CUSTOM_BACKEND_NETWORK_MISSING_CHAIN_ID: {
        id: 'TR_CUSTOM_BACKEND_NETWORK_MISSING_CHAIN_ID',
        defaultMessage: "Network doesn't have a chain ID configured",
    },
    TR_VALIDATING: {
        id: 'TR_VALIDATING',
        defaultMessage: 'Validating...',
    },
    TR_OTHER_COINS_USE_DEFAULT_BACKEND: {
        id: 'TR_OTHER_COINS_USE_DEFAULT_BACKEND',
        defaultMessage: 'Other networks use their own default backend',
    },
    TR_USE_DEFAULT_BACKENDS: {
        id: 'TR_USE_DEFAULT_BACKENDS',
        defaultMessage: 'Use default backends',
    },
    TR_CUSTOM_FIRMWARE_TITLE_DOWNLOAD: {
        id: 'TR_CUSTOM_FIRMWARE_TITLE_DOWNLOAD',
        defaultMessage: 'Select compatible firmware',
    },
    TR_CUSTOM_FIRMWARE_TITLE_UPLOAD: {
        id: 'TR_CUSTOM_FIRMWARE_TITLE_UPLOAD',
        defaultMessage: 'Upload custom firmware',
    },
    TR_CUSTOM_FIRMWARE_VERSION: {
        id: 'TR_CUSTOM_FIRMWARE_VERSION',
        defaultMessage: 'Custom',
    },
    SETTINGS_ADV_COIN_CONN_INFO_TITLE: {
        id: 'SETTINGS_ADV_COIN_CONN_INFO_TITLE',
        defaultMessage: 'Connection Info',
    },
    SETTINGS_ADV_COIN_CONN_INFO_URL: {
        id: 'SETTINGS_ADV_COIN_CONN_INFO_URL',
        defaultMessage: 'Connected to',
    },
    SETTINGS_ADV_COIN_CONN_INFO_BLOCK_HASH: {
        id: 'SETTINGS_ADV_COIN_CONN_INFO_BLOCK_HASH',
        defaultMessage: 'Block hash',
    },
    SETTINGS_ADV_COIN_CONN_INFO_BLOCK_HEIGHT: {
        id: 'SETTINGS_ADV_COIN_CONN_INFO_BLOCK_HEIGHT',
        defaultMessage: 'Block height',
    },
    SETTINGS_ADV_COIN_CONN_INFO_VERSION: {
        id: 'SETTINGS_ADV_COIN_CONN_INFO_VERSION',
        defaultMessage: 'Backend version',
    },
    SETTINGS_ADV_COIN_CONN_INFO_NOT_CONNECTED: {
        id: 'SETTINGS_ADV_COIN_CONN_INFO_NOT_CONNECTED',
        defaultMessage:
            'Connection to the backend server failed. Check your internet connection, verify your custom backend address, reconnect your device, and make sure {networkName} is enabled in Settings.',
    },
    TR_LABELING_ADD_LABEL: {
        id: 'TR_LABELING_ADD_LABEL',
        defaultMessage: 'Add label',
    },
    TR_LABELING_EDIT_LABEL: {
        id: 'TR_LABELING_EDIT_LABEL',
        defaultMessage: 'Edit label',
    },
    TR_LABELING_REMOVE_LABEL: {
        id: 'TR_LABELING_REMOVE_LABEL',
        defaultMessage: 'Remove label',
    },
    TR_LABELING_ADD_ADDRESS_LABEL: {
        id: 'TR_LABELING_ADD_ADDRESS_LABEL',
        defaultMessage: 'Add address label',
    },
    TR_LABELING_ON: {
        id: 'TR_LABELING_ON',
        defaultMessage: 'On',
    },
    TR_LABELING_OFF: {
        id: 'TR_LABELING_OFF',
        defaultMessage: 'Off',
    },
    TR_LABELING_LEGACY: {
        id: 'TR_LABELING_LEGACY',
        defaultMessage: 'Legacy',
    },
    TR_LABELING_LEGACY_DISABLED_TOOLTIP: {
        id: 'TR_LABELING_LEGACY_DISABLED_TOOLTIP',
        defaultMessage: 'Connect your Trezor to switch to legacy labeling',
    },
    TR_LABELING_SECURE_SYNC: {
        id: 'TR_LABELING_SECURE_SYNC',
        defaultMessage: 'Suite Sync',
    },
    TR_LABELING_ERROR: {
        id: 'TR_LABELING_ERROR',
        defaultMessage: 'There was an error saving your label. Try again.',
    },
    TR_SUITE_SYNC_SERVER_TREZOR_DEFAULT: {
        id: 'TR_SUITE_SYNC_SERVER_TREZOR_DEFAULT',
        defaultMessage: 'Trezor (default)',
    },
    TR_SUITE_SYNC_SERVER_CUSTOM: {
        id: 'TR_SUITE_SYNC_SERVER_CUSTOM',
        defaultMessage: 'Custom',
    },
    TR_SUITE_SYNC_SERVER_CUSTOM_PLACEHOLDER: {
        id: 'TR_SUITE_SYNC_SERVER_CUSTOM_PLACEHOLDER',
        defaultMessage: 'https://your-server.example.com',
    },
    TR_SUITE_SYNC_SERVER: {
        id: 'TR_SUITE_SYNC_SERVER',
        defaultMessage: 'Server',
    },
    TR_SUITE_SYNC_SERVER_MODAL: {
        id: 'TR_SUITE_SYNC_SERVER_MODAL',
        defaultMessage: 'Suite Sync server',
    },
    TR_SUITE_SYNC_SERVER_MODAL_DESCRIPTION: {
        id: 'TR_SUITE_SYNC_SERVER_MODAL_DESCRIPTION',
        defaultMessage: 'Connect to a custom server for more privacy and control.',
    },
    TR_GRAPH_MISSING_DATA_WITH_TOKENS: {
        id: 'TR_GRAPH_MISSING_DATA_WITH_TOKENS',
        defaultMessage:
            "{networks}, all token, and staking amounts are included in the portfolio balance, but aren't currently supported in the graph.",
    },
    TR_GRAPH_MISSING_DATA_NETWORKS: {
        id: 'TR_GRAPH_MISSING_DATA_NETWORKS',
        defaultMessage:
            "{networks} are included in your portfolio balance, but aren't currently supported in the graph.",
    },
    TR_GRAPH_MISSING_DATA_TOKENS: {
        id: 'TR_GRAPH_MISSING_DATA_TOKENS',
        defaultMessage:
            "All token and staking amounts are included in your portfolio balance, but aren't currently supported in the graph.",
    },
    TR_GRAPH_SHOW: {
        id: 'TR_GRAPH_SHOW',
        defaultMessage: 'Show graph',
    },
    TR_GRAPH_HIDE: {
        id: 'TR_GRAPH_HIDE',
        defaultMessage: 'Hide graph',
    },
    TR_EXPAND: {
        id: 'TR_EXPAND',
        defaultMessage: 'Expand',
    },
    TR_COLLAPSE: {
        id: 'TR_COLLAPSE',
        defaultMessage: 'Collapse',
    },
    METADATA_PROVIDER_NOT_FOUND_ERROR: {
        id: 'METADATA_PROVIDER_NOT_FOUND_ERROR',
        defaultMessage: 'Failed to find metadata in cloud provider.',
    },
    METADATA_PROVIDER_AUTH_ERROR: {
        id: 'METADATA_PROVIDER_AUTH_ERROR',
        defaultMessage:
            'Failed to sync labels with cloud storage provider {provider}. User was logged out.',
    },
    METADATA_PROVIDER_UNEXPECTED_ERROR: {
        id: 'METADATA_PROVIDER_UNEXPECTED_ERROR',
        defaultMessage:
            'Failed to sync labels with cloud storage provider {provider}. The user was logged out.',
    },
    TR_ENABLE_MORE_COINS: {
        id: 'TR_ENABLE_MORE_COINS',
        defaultMessage: 'Add networks',
    },
    TR_BACKUP_RECOVERY_SEED_FAILED_TITLE: {
        id: 'TR_BACKUP_RECOVERY_SEED_FAILED_TITLE',
        defaultMessage: 'Wallet backup failed',
    },
    TR_BACKUP_RECOVERY_SEED_FAILED_DESC: {
        id: 'TR_BACKUP_RECOVERY_SEED_FAILED_DESC',
        defaultMessage:
            "Your wallet backup failed. It's highly recommended to back up your wallet. Follow the link to learn how to create a wallet backup.",
    },
    TR_FEEDBACK_ANALYTICS_ITEM_OS: {
        id: 'TR_FEEDBACK_ANALYTICS_ITEM_OS',
        defaultMessage: 'Operating system',
    },
    TR_FEEDBACK_ANALYTICS_ITEM_BROWSER: {
        id: 'TR_FEEDBACK_ANALYTICS_ITEM_BROWSER',
        defaultMessage: 'Browser',
    },
    TR_FEEDBACK_ANALYTICS_ITEM_FW: {
        id: 'TR_FEEDBACK_ANALYTICS_ITEM_FW',
        defaultMessage: 'Device firmware version',
    },
    TR_FEEDBACK_ANALYTICS_ITEM_APP: {
        id: 'TR_FEEDBACK_ANALYTICS_ITEM_APP',
        defaultMessage: 'Trezor Suite version',
    },
    TR_FEEDBACK_CATEGORY_SELECT_PLACEHOLDER: {
        id: 'TR_FEEDBACK_CATEGORY_SELECT_PLACEHOLDER',
        defaultMessage: 'Select category...',
    },
    TR_FEEDBACK_CATEGORY_DASHBOARD: {
        id: 'TR_FEEDBACK_CATEGORY_DASHBOARD',
        defaultMessage: 'Dashboard',
    },
    TR_FEEDBACK_CATEGORY_ACCOUNT: {
        id: 'TR_FEEDBACK_CATEGORY_ACCOUNT',
        defaultMessage: 'Account',
    },
    TR_FEEDBACK_CATEGORY_SETTINGS: {
        id: 'TR_FEEDBACK_CATEGORY_SETTINGS',
        defaultMessage: 'Settings',
    },
    TR_FEEDBACK_CATEGORY_SEND: {
        id: 'TR_FEEDBACK_CATEGORY_SEND',
        defaultMessage: 'Send',
    },
    TR_FEEDBACK_CATEGORY_RECEIVE: {
        id: 'TR_FEEDBACK_CATEGORY_RECEIVE',
        defaultMessage: 'Receive',
    },
    TR_FEEDBACK_CATEGORY_TRADE: {
        id: 'TR_FEEDBACK_CATEGORY_TRADE',
        defaultMessage: 'Trade',
    },
    TR_FEEDBACK_CATEGORY_OTHER: {
        id: 'TR_FEEDBACK_CATEGORY_OTHER',
        defaultMessage: 'Other',
    },
    TR_FEEDBACK_CATEGORY_EXPERIMENTAL: {
        id: 'TR_FEEDBACK_CATEGORY_EXPERIMENTAL',
        defaultMessage: 'Experimental',
    },
    FIRMWARE_USER_HAS_SEED_CHECKBOX_DESC: {
        id: 'FIRMWARE_USER_HAS_SEED_CHECKBOX_DESC',
        defaultMessage: 'Yes, I do.',
    },
    FIRMWARE_USER_TAKES_RESPONSIBILITY_CHECKBOX_DESC: {
        id: 'FIRMWARE_USER_TAKES_RESPONSIBILITY_CHECKBOX_DESC',
        defaultMessage: 'I accept the risk.',
    },
    FIRMWARE_CONNECT_IN_NORMAL_MODEL_NO_BUTTON: {
        id: 'FIRMWARE_CONNECT_IN_NORMAL_MODEL_NO_BUTTON',
        defaultMessage: "Don't hold any buttons while connecting the cable.",
    },
    TR_TAKES_N_MINUTES: {
        id: 'TR_TAKES_N_MINUTES',
        defaultMessage: 'Takes ~15 mins',
    },
    TR_INPUTS_OUTPUTS: {
        id: 'TR_INPUTS_OUTPUTS',
        defaultMessage: 'Inputs & outputs',
    },
    TR_MY_INPUTS_AND_OUTPUTS: {
        id: 'TR_MY_INPUTS_AND_OUTPUTS',
        defaultMessage: 'My inputs and outputs',
    },
    TR_OTHER_INPUTS_AND_OUTPUTS: {
        id: 'TR_OTHER_INPUTS_AND_OUTPUTS',
        defaultMessage: 'Other inputs and outputs',
    },
    TR_CHAINED_TXS: {
        id: 'TR_CHAINED_TXS',
        defaultMessage: 'Chained transactions',
    },
    TR_AMOUNT_REDUCED_TXS: {
        id: 'TR_AMOUNT_REDUCED_TXS',
        defaultMessage: 'Amount reduced',
    },
    TR_DATA: {
        id: 'TR_DATA',
        defaultMessage: 'Data',
    },
    TR_AFFECTED_TXS: {
        id: 'TR_AFFECTED_TXS',
        defaultMessage: 'This operation will remove the following transactions from the mempool',
    },
    TR_AFFECTED_TXS_HEADER: {
        id: 'TR_AFFECTED_TXS_HEADER',
        defaultMessage:
            'Chained transactions are created from the output of this initial transaction',
    },
    TR_AFFECTED_TXS_OWN: {
        id: 'TR_AFFECTED_TXS_OWN',
        defaultMessage: 'Your transactions',
    },
    TR_AFFECTED_TXS_OTHERS: {
        id: 'TR_AFFECTED_TXS_OTHERS',
        defaultMessage: 'Transactions created from other accounts',
    },
    TR_OUTPUTS: {
        id: 'TR_OUTPUTS',
        defaultMessage: 'Outputs',
    },
    TR_INPUTS: {
        id: 'TR_INPUTS',
        defaultMessage: 'Inputs',
    },
    TR_TX_TAB_AMOUNT: {
        id: 'TR_TX_TAB_AMOUNT',
        defaultMessage: 'Amount',
        description: 'Title of a tab in a transaction detail modal',
    },
    TR_TODAY_DATE: {
        id: 'TR_TODAY_DATE',
        defaultMessage: 'Today, {date}',
    },
    TR_UPDATE_MODAL_AVAILABLE_HEADING: {
        id: 'TR_UPDATE_MODAL_AVAILABLE_HEADING',
        defaultMessage: 'Update available',
    },
    TR_UPDATE_MODAL_WHATS_NEW: {
        id: 'TR_UPDATE_MODAL_WHATS_NEW',
        defaultMessage: "What's new",
    },
    TR_UPDATE_MODAL_YOUR_VERSION: {
        id: 'TR_UPDATE_MODAL_YOUR_VERSION',
        defaultMessage: 'Current version: {version}',
    },
    TR_UPDATE_MODAL_ENABLE_AUTO_UPDATES: {
        id: 'TR_UPDATE_MODAL_ENABLE_AUTO_UPDATES',
        defaultMessage: 'Enable automatic updates',
    },
    TR_UPDATE_MODAL_NOT_NOW: {
        id: 'TR_UPDATE_MODAL_NOT_NOW',
        defaultMessage: 'Not now',
    },
    TR_UPDATE_MODAL_START_DOWNLOAD: {
        id: 'TR_UPDATE_MODAL_START_DOWNLOAD',
        defaultMessage: 'Download',
    },
    TR_UPDATE_MODAL_INSTALL_NOW_OR_LATER: {
        id: 'TR_UPDATE_MODAL_INSTALL_NOW_OR_LATER',
        defaultMessage: 'Install update now?',
    },
    TR_UPDATE_MODAL_INSTALL_AND_RESTART: {
        id: 'TR_UPDATE_MODAL_INSTALL_AND_RESTART',
        defaultMessage: 'Update & restart',
    },
    TR_UPDATE_MODAL_UPDATE_ON_QUIT: {
        id: 'TR_UPDATE_MODAL_UPDATE_ON_QUIT',
        defaultMessage: 'Update on quit',
    },
    TR_BACKGROUND_DOWNLOAD: {
        id: 'TR_BACKGROUND_DOWNLOAD',
        defaultMessage: 'Download in background',
    },
    TR_VERSION_HAS_BEEN_RELEASED: {
        id: 'TR_VERSION_HAS_BEEN_RELEASED',
        defaultMessage: 'Version {version} has been released',
    },
    TR_WERE_CONSTANTLY_WORKING_TO_IMPROVE: {
        id: 'TR_WERE_CONSTANTLY_WORKING_TO_IMPROVE',
        defaultMessage:
            'Download the latest version of Trezor Suite for improved performance and features.',
    },
    TR_UPDATE_MODAL_UPDATE_DOWNLOADED: {
        id: 'TR_UPDATE_MODAL_UPDATE_DOWNLOADED',
        defaultMessage: 'Update downloaded',
    },
    TR_UPDATE_MODAL_RESTART_NEEDED: {
        id: 'TR_UPDATE_MODAL_RESTART_NEEDED',
        defaultMessage: 'This will restart Trezor Suite.',
    },
    SETTINGS_UPDATE_CHECKING: {
        id: 'SETTINGS_UPDATE_CHECKING',
        defaultMessage: 'Checking...',
    },
    SETTINGS_UPDATE_CHECK: {
        id: 'SETTINGS_UPDATE_CHECK',
        defaultMessage: 'Check for updates',
    },
    SETTINGS_UPDATE_AVAILABLE: {
        id: 'SETTINGS_UPDATE_AVAILABLE',
        defaultMessage: 'Download update',
    },
    SETTINGS_UPDATE_DOWNLOADING: {
        id: 'SETTINGS_UPDATE_DOWNLOADING',
        defaultMessage: 'Downloading...',
    },
    SETTINGS_UPDATE_READY: {
        id: 'SETTINGS_UPDATE_READY',
        defaultMessage: 'Install now',
    },
    TR_BACKUP_CHECKBOX_1_TITLE: {
        id: 'TR_BACKUP_CHECKBOX_1_TITLE',
        defaultMessage:
            'I can recover my assets with my wallet backup if I lose or damage my Trezor.',
    },
    TR_BACKUP_CHECKBOX_1_DESCRIPTION: {
        id: 'TR_BACKUP_CHECKBOX_1_DESCRIPTION',
        defaultMessage:
            'Make sure you wrote down each word in the exact order it was given to you. Keep your wallet backup card dry and free from smudges.',
    },
    TR_BACKUP_CHECKBOX_2_TITLE: {
        id: 'TR_BACKUP_CHECKBOX_2_TITLE',
        defaultMessage:
            "I'll never take a picture of my wallet backup or store it anywhere digital.",
    },
    TR_BACKUP_CHECKBOX_2_DESCRIPTION: {
        id: 'TR_BACKUP_CHECKBOX_2_DESCRIPTION',
        defaultMessage:
            "Don't save your wallet backup on your phone or on any device that could be hacked, including a cloud service.",
    },
    TR_BACKUP_CHECKBOX_3_TITLE: {
        id: 'TR_BACKUP_CHECKBOX_3_TITLE',
        defaultMessage: "I'll store my wallet backup securely and never share it with anyone.",
    },
    TR_BACKUP_CHECKBOX_3_DESCRIPTION: {
        id: 'TR_BACKUP_CHECKBOX_3_DESCRIPTION',
        defaultMessage:
            'Hide it well and use proper safeguards to ensure that you are the only person who ever sees your wallet backup.',
    },
    TR_PIN_HEADING_INITIAL: {
        id: 'TR_PIN_HEADING_INITIAL',
        defaultMessage: 'Set your PIN',
    },
    TR_RECOVER_YOUR_WALLET_FROM: {
        id: 'TR_RECOVER_YOUR_WALLET_FROM',
        defaultMessage: 'Recover a wallet using a wallet backup',
    },
    TR_SELECT_RECOVERY_METHOD: {
        id: 'TR_SELECT_RECOVERY_METHOD',
        defaultMessage: 'Select wallet recovery method',
    },
    TR_WALLET_RECOVERED_FROM_SEED: {
        id: 'TR_WALLET_RECOVERED_FROM_SEED',
        defaultMessage: 'Wallet recovery complete',
    },
    TR_RECOVERY_FAILED: {
        id: 'TR_RECOVERY_FAILED',
        defaultMessage: 'Wallet recovery failed',
    },
    TR_ACCOUNT_SEARCH_ACTIVATE_NETWORK_TITLE: {
        id: 'TR_ACCOUNT_SEARCH_ACTIVATE_NETWORK_TITLE',
        defaultMessage: 'No {network} account found',
    },
    TR_ACCOUNT_SEARCH_ACTIVATE_NETWORK_DESC: {
        id: 'TR_ACCOUNT_SEARCH_ACTIVATE_NETWORK_DESC',
        defaultMessage: 'Activate an account to continue with this transaction.',
    },
    TR_ACCOUNT_SEARCH_ACTIVATE_NETWORK_CTA: {
        id: 'TR_ACCOUNT_SEARCH_ACTIVATE_NETWORK_CTA',
        defaultMessage: 'Activate {network}',
    },
    TR_ACCOUNT_SEARCH_NO_RESULTS: {
        id: 'TR_ACCOUNT_SEARCH_NO_RESULTS',
        defaultMessage: 'No results',
    },
    TR_ACCOUNT_NO_ACCOUNTS: {
        id: 'TR_ACCOUNT_NO_ACCOUNTS',
        defaultMessage: 'No accounts',
    },
    TR_COLOR_SCHEME: {
        id: 'TR_COLOR_SCHEME',
        defaultMessage: 'Color scheme',
    },
    TR_COLOR_SCHEME_DESCRIPTION: {
        id: 'TR_COLOR_SCHEME_DESCRIPTION',
        defaultMessage:
            "Select light mode, dark mode, or follow your system's appearance settings.",
    },
    TR_COLOR_SCHEME_DARK: {
        id: 'TR_COLOR_SCHEME_DARK',
        defaultMessage: 'Dark',
    },
    TR_COLOR_SCHEME_LIGHT: {
        id: 'TR_COLOR_SCHEME_LIGHT',
        defaultMessage: 'Light',
    },
    TR_EXPORT_SEARCH_FILTER_ACTIVE: {
        id: 'TR_EXPORT_SEARCH_FILTER_ACTIVE',
        defaultMessage: 'Search filter applied for export',
    },
    TR_EXPORT_SEARCH_FILTER_INACTIVE: {
        id: 'TR_EXPORT_SEARCH_FILTER_INACTIVE',
        defaultMessage: 'Tip: Filter export by searching',
    },
    TR_EXPORT_AS: {
        id: 'TR_EXPORT_AS',
        defaultMessage: 'Export as {as}',
    },
    TR_HIDE_TOKEN: {
        id: 'TR_HIDE_TOKEN',
        defaultMessage: 'Hide token',
    },
    TR_UNHIDE_TOKEN: {
        id: 'TR_UNHIDE_TOKEN',
        defaultMessage: 'Show token',
    },
    TR_HIDE_COLLECTION: {
        id: 'TR_HIDE_COLLECTION',
        defaultMessage: 'Hide collection',
    },
    TR_UNHIDE: {
        id: 'TR_UNHIDE',
        defaultMessage: 'Show',
    },
    TR_VIEW_ALL_TRANSACTION: {
        id: 'TR_VIEW_ALL_TRANSACTION',
        defaultMessage: 'View all transactions',
    },
    TR_VIEW_IN_EXPLORER: {
        id: 'TR_VIEW_IN_EXPLORER',
        defaultMessage: 'View in explorer',
    },
    TR_EXPLORER: {
        id: 'TR_EXPLORER',
        defaultMessage: 'Explorer',
    },
    TR_EXPLORER_DEFAULT: {
        id: 'TR_EXPLORER_DEFAULT',
        defaultMessage: 'Default explorer',
    },
    TR_EXPLORER_CUSTOM: {
        id: 'TR_EXPLORER_CUSTOM',
        defaultMessage: 'Custom explorer',
    },
    TR_EXPLORER_BASE_URL: {
        id: 'TR_EXPLORER_BASE_URL',
        defaultMessage: 'Root URL',
    },
    TR_EXPLORER_TX: {
        id: 'TR_EXPLORER_TX',
        defaultMessage: 'Transaction',
    },
    TR_EXPLORER_ADDRESS: {
        id: 'TR_EXPLORER_ADDRESS',
        defaultMessage: 'Address',
    },
    TR_EXPLORER_NFT: {
        id: 'TR_EXPLORER_NFT',
        defaultMessage: 'NFT',
    },
    TR_EXPLORER_QUERY_STRING: {
        id: 'TR_EXPLORER_QUERY_STRING',
        defaultMessage: 'Query string',
    },
    TR_EXPLORER_TOKEN: {
        id: 'TR_EXPLORER_TOKEN',
        defaultMessage: 'Token',
    },
    TR_EXPLORER_CONTRACT: {
        id: 'TR_EXPLORER_CONTRACT',
        defaultMessage: 'Contract',
    },
    TR_EXPLORER_SET_DEFAULT: {
        id: 'TR_EXPLORER_SET_DEFAULT',
        defaultMessage: 'Set to default',
    },
    TR_EXPLORER_INVALID_URL: {
        id: 'TR_EXPLORER_INVALID_URL',
        defaultMessage: 'Invalid URL',
    },
    TR_EXPLORER_INVALID_SUFFIX: {
        id: 'TR_EXPLORER_INVALID_SUFFIX',
        defaultMessage: 'This field is required',
    },
    TR_EXPORT_FAIL: {
        id: 'TR_EXPORT_FAIL',
        defaultMessage: 'Export failed',
    },
    TR_SEARCH: {
        id: 'TR_SEARCH',
        defaultMessage: 'Search',
    },
    TR_SEARCH_FAIL: {
        id: 'TR_SEARCH_FAIL',
        defaultMessage: 'Search failed.',
    },
    TR_RANGE: {
        id: 'TR_RANGE',
        defaultMessage: 'range',
    },
    TR_BUMP_FEE: {
        id: 'TR_BUMP_FEE',
        defaultMessage: 'Speed up',
    },
    TR_CANCEL_TX: {
        id: 'TR_CANCEL_TX',
        defaultMessage: 'Cancel',
    },
    TR_CANCEL_TX_BUTTON: {
        id: 'TR_CANCEL_TX_BUTTON',
        defaultMessage: 'Cancel transaction',
    },
    TR_CANCEL_TX_HEADER: {
        id: 'TR_CANCEL_TX_HEADER',
        defaultMessage: 'Cancel transaction',
    },
    TR_CANCEL_TX_NOTICE: {
        id: 'TR_CANCEL_TX_NOTICE',
        defaultMessage:
            'Once the transaction is canceled successfully, your funds (minus the transaction fee) will be returned to your account.',
    },
    TR_CANCEL_TX_FEE: {
        id: 'TR_CANCEL_TX_FEE',
        defaultMessage: 'Transaction fee',
    },
    TR_CANCEL_TX_NOTICE_EVM: {
        id: 'TR_CANCEL_TX_NOTICE_EVM',
        defaultMessage:
            'Canceling creates a zero-value transaction with a higher gas fee to replace the pending one. Cancellation is not guaranteed and the original transaction may still be confirmed.',
    },
    TR_CANCEL_TX_ORIGINAL_FEE: {
        id: 'TR_CANCEL_TX_ORIGINAL_FEE',
        defaultMessage: 'Original fee',
    },
    TR_CANCEL_TX_RETURN_TO_YOUR_WALLET: {
        id: 'TR_CANCEL_TX_RETURN_TO_YOUR_WALLET',
        defaultMessage: 'Return to your account',
    },
    TR_CANCEL_TX_FAILED_ALREADY_MINED: {
        id: 'TR_CANCEL_TX_FAILED_ALREADY_MINED',
        defaultMessage: 'Cancel transaction failed',
    },
    TR_CANCEL_TX_FAILED_ALREADY_MINED_DESCRIPTION: {
        id: 'TR_CANCEL_TX_FAILED_ALREADY_MINED_DESCRIPTION',
        defaultMessage:
            "The transaction couldn't be canceled as it's just been confirmed on the network.",
    },
    TR_CANCEL_TX_GENERIC_ERROR: {
        id: 'TR_CANCEL_TX_GENERIC_ERROR',
        defaultMessage: 'Error: transaction cannot be canceled ({error})',
    },
    TR_REPLACE_BY_FEE_FAILED_ALREADY_MINED: {
        id: 'TR_REPLACE_BY_FEE_FAILED_ALREADY_MINED',
        defaultMessage: 'Replace transaction failed',
    },
    TR_REPLACE_BY_FEE_FAILED_ALREADY_MINED_DESCRIPTION: {
        id: 'TR_REPLACE_BY_FEE_FAILED_ALREADY_MINED_DESCRIPTION',
        defaultMessage:
            "The transaction couldn't be replaced as it's just been confirmed on the network.",
    },
    TR_BUMP_FEE_SUBTEXT: {
        id: 'TR_BUMP_FEE_SUBTEXT',
        defaultMessage: 'Speed up this transaction confirmation by paying a higher fee.',
    },
    TR_REPLACE_TX: {
        id: 'TR_REPLACE_TX',
        defaultMessage: 'Replace transaction',
    },
    TR_CONFIRMING_TX: {
        id: 'TR_CONFIRMING_TX',
        defaultMessage: 'Confirming transaction',
    },
    TR_CURRENT_FEE_SPEED_UP: {
        id: 'TR_CURRENT_FEE_SPEED_UP',
        defaultMessage: 'Current fee {feeRate}',
    },
    TR_CURRENT_MAXIMUM_FEE_SPEED_UP: {
        id: 'TR_CURRENT_MAXIMUM_FEE_SPEED_UP',
        defaultMessage: 'Current maximum fee',
    },
    TR_NEW_FEE: {
        id: 'TR_NEW_FEE',
        defaultMessage: 'New fee',
    },
    TR_NEW_MAXIMUM_FEE: {
        id: 'TR_NEW_MAXIMUM_FEE',
        defaultMessage: 'New maximum fee',
    },
    TR_INCREASE_FEE_BY: {
        id: 'TR_INCREASE_FEE_BY',
        defaultMessage: 'Increase your fee by',
    },
    TR_INCREASED_FEE: {
        id: 'TR_INCREASED_FEE',
        defaultMessage: 'New transaction fee',
    },
    TR_DECREASE_TX: {
        id: 'TR_DECREASE_TX',
        defaultMessage:
            "You don't have enough funds to cover the fee. The final amount needs to be reduced to speed up the transaction.",
    },
    TR_RBF_ORIGINAL_AMOUNT: {
        id: 'TR_RBF_ORIGINAL_AMOUNT',
        defaultMessage: 'Original amount',
    },
    TR_RBF_NEW_AMOUNT: {
        id: 'TR_RBF_NEW_AMOUNT',
        defaultMessage: 'New amount',
    },
    TR_DECREASED_AMOUNT_SELECTION_EXPLANATION: {
        id: 'TR_DECREASED_AMOUNT_SELECTION_EXPLANATION',
        defaultMessage: 'Select the amount to deduct to pay for the increased fee.',
    },
    TR_DECREASE_AMOUNT_BY: {
        id: 'TR_DECREASE_AMOUNT_BY',
        defaultMessage: 'Decrease amount by',
    },
    TR_DECREASED_AMOUNT: {
        id: 'TR_DECREASED_AMOUNT',
        defaultMessage: 'New amount',
    },
    TR_FEE_RATE: {
        id: 'TR_FEE_RATE',
        defaultMessage: 'Fee rate',
    },
    TR_SEARCH_TOKENS: {
        id: 'TR_SEARCH_TOKENS',
        defaultMessage: 'Search tokens',
    },
    TR_SEARCH_COLLECTIONS: {
        id: 'TR_SEARCH_COLLECTIONS',
        defaultMessage: 'Search collections',
    },
    TR_SEARCH_TRANSACTIONS: {
        id: 'TR_SEARCH_TRANSACTIONS',
        defaultMessage: 'Search transactions',
    },
    TR_TX_SEARCH_PLACEHOLDER: {
        id: 'TR_TX_SEARCH_PLACEHOLDER',
        defaultMessage: 'Search transactions, or filter by type, status, date…',
        description: 'Placeholder of the empty transaction search bar.',
    },
    TR_TX_SEARCH_PLACEHOLDER_WITH_FILTERS: {
        id: 'TR_TX_SEARCH_PLACEHOLDER_WITH_FILTERS',
        defaultMessage: 'Add a filter or search',
        description: 'Placeholder of the transaction search bar once it holds a filter.',
    },
    TR_TX_SEARCH_FILTER_BY: {
        id: 'TR_TX_SEARCH_FILTER_BY',
        defaultMessage: 'Filter by',
        description: 'Heading above the list of filter kinds in the transaction search bar.',
    },
    TR_TX_SEARCH_SUGGESTED_FILTERS: {
        id: 'TR_TX_SEARCH_SUGGESTED_FILTERS',
        defaultMessage: 'Filters',
        description:
            'Heading above the filters suggested for the typed text in the transaction search bar.',
    },
    TR_TX_SEARCH_SUGGESTED_FILTER: {
        id: 'TR_TX_SEARCH_SUGGESTED_FILTER',
        defaultMessage: '{kind}: {value}',
        description: 'A suggested filter in the transaction search bar, e.g. "Network: Bitcoin".',
    },
    TR_TX_SEARCH_FOR_TEXT: {
        id: 'TR_TX_SEARCH_FOR_TEXT',
        defaultMessage: 'Search for “{query}” in IDs, addresses, labels and amounts',
        description:
            'Row of the transaction search bar that runs the text search for what was typed.',
    },
    TR_TX_SEARCH_REMOVE_FILTER: {
        id: 'TR_TX_SEARCH_REMOVE_FILTER',
        defaultMessage: 'Remove filter',
        description:
            'Accessible name of the button that removes one filter from the transaction search bar.',
    },
    TR_TX_SEARCH_CUSTOM_RANGE: {
        id: 'TR_TX_SEARCH_CUSTOM_RANGE',
        defaultMessage: 'Custom range…',
        description: 'Opens a calendar to filter transactions by a range of days.',
    },
    TR_TX_FILTER_ACCOUNT: {
        id: 'TR_TX_FILTER_ACCOUNT',
        defaultMessage: 'Account',
        description: 'Name of the transaction filter by account.',
    },
    TR_TX_FILTER_NETWORK: {
        id: 'TR_TX_FILTER_NETWORK',
        defaultMessage: 'Network',
        description: 'Name of the transaction filter by network.',
    },
    TR_TX_FILTER_ASSET: {
        id: 'TR_TX_FILTER_ASSET',
        defaultMessage: 'Asset',
        description: 'Name of the transaction filter by coin or token.',
    },
    TR_TX_FILTER_TYPE: {
        id: 'TR_TX_FILTER_TYPE',
        defaultMessage: 'Type',
        description: 'Name of the transaction filter by what the transaction did.',
    },
    TR_TX_FILTER_STATUS: {
        id: 'TR_TX_FILTER_STATUS',
        defaultMessage: 'Status',
        description: 'Name of the transaction filter by confirmation status.',
    },
    TR_TX_FILTER_DATE: {
        id: 'TR_TX_FILTER_DATE',
        defaultMessage: 'Date',
        description: 'Name of the transaction filter by date.',
    },
    TR_TX_FILTER_LABEL: {
        id: 'TR_TX_FILTER_LABEL',
        defaultMessage: 'Label',
        description: 'Name of the transaction filter by whether a transaction has a label.',
    },
    TR_TX_FILTER_SELECTED_MORE: {
        id: 'TR_TX_FILTER_SELECTED_MORE',
        defaultMessage: '{value} +{count}',
        description:
            'A filter chip with several values selected: the first value and how many more.',
    },
    TR_TX_FILTER_TYPE_STELLAR_OPERATION: {
        id: 'TR_TX_FILTER_TYPE_STELLAR_OPERATION',
        defaultMessage: 'Account operation',
        description:
            'Transaction type filter for Stellar operations that move no value, such as a trustline or account settings change.',
    },
    TR_TX_FILTER_STATUS_PENDING: {
        id: 'TR_TX_FILTER_STATUS_PENDING',
        defaultMessage: 'Pending',
    },
    TR_TX_FILTER_STATUS_CONFIRMED: {
        id: 'TR_TX_FILTER_STATUS_CONFIRMED',
        defaultMessage: 'Confirmed',
    },
    TR_TX_FILTER_STATUS_FAILED: {
        id: 'TR_TX_FILTER_STATUS_FAILED',
        defaultMessage: 'Failed',
    },
    TR_TX_FILTER_DATE_TODAY: {
        id: 'TR_TX_FILTER_DATE_TODAY',
        defaultMessage: 'Today',
    },
    TR_TX_FILTER_DATE_LAST_7_DAYS: {
        id: 'TR_TX_FILTER_DATE_LAST_7_DAYS',
        defaultMessage: 'Last 7 days',
    },
    TR_TX_FILTER_DATE_LAST_30_DAYS: {
        id: 'TR_TX_FILTER_DATE_LAST_30_DAYS',
        defaultMessage: 'Last 30 days',
    },
    TR_TX_FILTER_DATE_LAST_3_MONTHS: {
        id: 'TR_TX_FILTER_DATE_LAST_3_MONTHS',
        defaultMessage: 'Last 3 months',
    },
    TR_TX_FILTER_DATE_THIS_YEAR: {
        id: 'TR_TX_FILTER_DATE_THIS_YEAR',
        defaultMessage: 'This year',
    },
    TR_TX_FILTER_LABEL_WITH: {
        id: 'TR_TX_FILTER_LABEL_WITH',
        defaultMessage: 'With a label',
    },
    TR_TX_FILTER_LABEL_WITHOUT: {
        id: 'TR_TX_FILTER_LABEL_WITHOUT',
        defaultMessage: 'Without a label',
    },
    TR_NO_SEARCH_RESULTS: {
        id: 'TR_NO_SEARCH_RESULTS',
        defaultMessage: 'No results',
    },
    TR_TRANSACTIONS_SEARCH_PRO_TIP: {
        id: 'TR_TRANSACTIONS_SEARCH_PRO_TIP',
        defaultMessage:
            'Enhance your search by using logical operators like <span><, >, |, &, =, !=</span>',
    },
    TR_TRANSACTIONS_SEARCH_TIP_1: {
        id: 'TR_TRANSACTIONS_SEARCH_TIP_1',
        defaultMessage:
            'Tip: Search for transaction IDs, addresses, tokens, labels, amounts, and dates.',
    },
    TR_TRANSACTIONS_SEARCH_TIP_2: {
        id: 'TR_TRANSACTIONS_SEARCH_TIP_2',
        defaultMessage:
            'Tip: Use the greater than (>) and less than (<) symbols for amount searches. For example <strong> 1</strong> will show all transactions that have an amount of 1 and higher.',
    },
    TR_TRANSACTIONS_SEARCH_TIP_3: {
        id: 'TR_TRANSACTIONS_SEARCH_TIP_3',
        defaultMessage:
            'Tip: Search for exact amounts using the equal (=) symbol. For example <strong>= 0.01</strong> will show only transactions that have an amount of exactly 0.01.',
    },
    TR_TRANSACTIONS_SEARCH_TIP_4: {
        id: 'TR_TRANSACTIONS_SEARCH_TIP_4',
        defaultMessage:
            'Tip: Exclude an amount by using the exclamation mark and equal symbols together (!=). For example <strong>!= -0.01</strong> will show all transactions except the ones with an amount of -0.01.',
    },
    TR_TRANSACTIONS_SEARCH_TIP_5: {
        id: 'TR_TRANSACTIONS_SEARCH_TIP_5',
        defaultMessage:
            'Tip: Dates can be searched using the <strong>YYYY-MM-DD</strong> format. For example <strong>{lastYear}-12-14</strong> will show all transactions on December 14th, {lastYear}.',
    },
    TR_TRANSACTIONS_SEARCH_TIP_6: {
        id: 'TR_TRANSACTIONS_SEARCH_TIP_6',
        defaultMessage:
            'Tip: Use greater than (>) and lesser than (<) symbols on date searches. For example <strong>> {lastYear}-12-01</strong> will show all transactions on and after December 1st, {lastYear}.',
    },
    TR_TRANSACTIONS_SEARCH_TIP_7: {
        id: 'TR_TRANSACTIONS_SEARCH_TIP_7',
        defaultMessage:
            'Tip: Exclude a date by using the exclamation mark and equal symbols together (!=). For example <strong>!= {lastYear}-12-14</strong> will show all transactions except the ones on December 14th, {lastYear}.',
    },
    TR_TRANSACTIONS_SEARCH_TIP_8: {
        id: 'TR_TRANSACTIONS_SEARCH_TIP_8',
        defaultMessage:
            'Tip: Display results matching at least one of multiple searches by grouping them with the OR operator (|). For example <strong>{lastYear}-11-30 | {lastYear}-12-01</strong> will show all transactions that occurred on the 30th of November or the 1st of December {lastYear}.',
    },
    TR_TRANSACTIONS_SEARCH_TIP_9: {
        id: 'TR_TRANSACTIONS_SEARCH_TIP_9',
        defaultMessage:
            'Tip: Display results matching multiple searches by grouping them with the AND operator (&). For example <strong>> {lastYear}-12-01 & < {lastYear}-12-31 & > 0</strong> will show all incoming (amount higher than 0) transactions in December {lastYear}.',
    },
    TR_TRANSACTIONS_SEARCH_TIP_10: {
        id: 'TR_TRANSACTIONS_SEARCH_TIP_10',
        defaultMessage:
            'Tip: Combine AND (&) and OR (|) operators for more complex searches. For example <strong>> {lastYear}-01-01 & < {lastYear}-01-31 | > {lastYear}-12-01 & < {lastYear}-12-31</strong> will show all transactions in January or December {lastYear}.',
    },
    TR_INTERNAL_TRANSACTIONS: {
        id: 'TR_INTERNAL_TRANSACTIONS',
        defaultMessage: 'Internal Transfers',
    },
    TR_TOKEN_TRANSFERS: {
        id: 'TR_TOKEN_TRANSFERS',
        defaultMessage: '{standard} Token Transfers',
    },
    TR_CONTRACT_ADDRESS: {
        id: 'TR_CONTRACT_ADDRESS',
        defaultMessage: 'Contract address',
    },
    TR_TOKEN_ADDRESS: {
        id: 'TR_TOKEN_ADDRESS',
        defaultMessage: 'Token address',
    },
    TR_POLICY_ID_ADDRESS: {
        id: 'TR_POLICY_ID_ADDRESS',
        defaultMessage: 'Policy ID:',
    },
    TR_FINGERPRINT_ADDRESS: {
        id: 'TR_FINGERPRINT_ADDRESS',
        defaultMessage: 'Fingerprint:',
    },
    TR_PAGINATION_NEWER: {
        id: 'TR_PAGINATION_NEWER',
        defaultMessage: 'Newer',
    },
    TR_PAGINATION_OLDER: {
        id: 'TR_PAGINATION_OLDER',
        defaultMessage: 'Older',
    },
    TR_PAGINATION_GO: {
        id: 'TR_PAGINATION_GO',
        defaultMessage: 'Go',
    },
    TR_TXID: {
        id: 'TR_TXID',
        defaultMessage: 'Tx ID',
    },
    TR_TXID_RBF: {
        id: 'TR_TXID_RBF',
        defaultMessage: 'Original transaction ID to be replaced',
    },
    TR_SIZE: {
        id: 'TR_SIZE',
        defaultMessage: 'Size',
    },
    TR_BYTES: {
        id: 'TR_BYTES',
        defaultMessage: 'bytes',
    },
    TR_DATE_DAY_LONG: {
        id: 'TR_DATE_DAY_LONG',
        defaultMessage: '1 day',
    },
    TR_DATE_DAY_SHORT: {
        id: 'TR_DATE_DAY_SHORT',
        defaultMessage: '1D',
    },
    TR_DATE_WEEK_LONG: {
        id: 'TR_DATE_WEEK_LONG',
        defaultMessage: '1 week',
    },
    TR_DATE_WEEK_SHORT: {
        id: 'TR_DATE_WEEK_SHORT',
        defaultMessage: '1W',
    },
    TR_DATE_MONTH_LONG: {
        id: 'TR_DATE_MONTH_LONG',
        defaultMessage: '1 month',
    },
    TR_DATE_MONTH_SHORT: {
        id: 'TR_DATE_MONTH_SHORT',
        defaultMessage: '1M',
    },
    TR_DATE_YEAR_LONG: {
        id: 'TR_DATE_YEAR_LONG',
        defaultMessage: '1 year',
    },
    TR_DATE_YEAR_SHORT: {
        id: 'TR_DATE_YEAR_SHORT',
        defaultMessage: '1Y',
    },
    TR_SUITE_META_DESCRIPTION: {
        id: 'TR_SUITE_META_DESCRIPTION',
        defaultMessage:
            'New desktop & browser app for Trezor hardware wallets. Trezor Suite brings significant improvements across our three key pillars of usability, security, and privacy.',
    },
    TR_DATABASE_UPGRADE_BLOCKED: {
        id: 'TR_DATABASE_UPGRADE_BLOCKED',
        defaultMessage: 'Database upgrade blocked by another app instance',
    },
    TR_THIS_INSTANCE_IS_BLOCKING: {
        id: 'TR_THIS_INSTANCE_IS_BLOCKING',
        defaultMessage: 'This instance is blocking a database upgrade',
    },
    TR_DATABASE_CORRUPTED: {
        id: 'TR_DATABASE_CORRUPTED',
        defaultMessage: 'Database is corrupted',
    },
    TR_RUNNING_MULTIPLE_INSTANCES: {
        id: 'TR_RUNNING_MULTIPLE_INSTANCES',
        defaultMessage:
            'It seems you are running multiple instances of the app. If you are using Suite in other window or tab, close it and refresh the app.',
    },
    TR_BUG: {
        id: 'TR_BUG',
        defaultMessage: 'Bug',
    },
    TR_SUGGESTION: {
        id: 'TR_SUGGESTION',
        defaultMessage: 'Feedback',
    },
    TR_GUIDE_BUG_LABEL: {
        id: 'TR_GUIDE_BUG_LABEL',
        defaultMessage: 'Is something wrong?',
    },
    TR_GUIDE_SUGGESTION_LABEL: {
        id: 'TR_GUIDE_SUGGESTION_LABEL',
        defaultMessage: 'How are we doing?',
    },
    TR_GUIDE_SUPPORT: {
        id: 'TR_GUIDE_SUPPORT',
        defaultMessage: 'Trezor Support',
    },
    TR_GUIDE_SUPPORT_CONSENT_TITLE: {
        id: 'TR_GUIDE_SUPPORT_CONSENT_TITLE',
        defaultMessage: 'Get faster support',
    },
    TR_GUIDE_SUPPORT_CONSENT_TOGGLE: {
        id: 'TR_GUIDE_SUPPORT_CONSENT_TOGGLE',
        defaultMessage: 'Temporarily share system info',
    },
    TR_GUIDE_SUPPORT_CONSENT_DESCRIPTION: {
        id: 'TR_GUIDE_SUPPORT_CONSENT_DESCRIPTION',
        defaultMessage:
            'Securely share your firmware version, Trezor Suite version, and hardware wallet model with Trezor Support so we can resolve your issue faster. Your balances and account details are never shared.',
    },
    TR_GUIDE_SUPPORT_CONSENT_BUTTON: {
        id: 'TR_GUIDE_SUPPORT_CONSENT_BUTTON',
        defaultMessage: 'Contact Trezor Support',
    },
    TR_GUIDE_SUPPORT_DEVICE_DISCONNECTED: {
        id: 'TR_GUIDE_SUPPORT_DEVICE_DISCONNECTED',
        defaultMessage: 'Trezor disconnected',
    },
    TR_GUIDE_FORUM: {
        id: 'TR_GUIDE_FORUM',
        defaultMessage: 'Trezor Forum',
    },
    TR_GUIDE_HELP_AND_SUPPORT: {
        id: 'TR_GUIDE_HELP_AND_SUPPORT',
        defaultMessage: 'Help & Support',
        description: 'Tooltip and aria-label of the Guide icon in the bottom-right corner.',
    },
    TR_GUIDE_HELP_AND_FEEDBACK: {
        id: 'TR_GUIDE_HELP_AND_FEEDBACK',
        defaultMessage: 'Help & Feedback',
        description: 'Title of the card inside the Guide panel that opens support and feedback.',
    },
    TR_GUIDE_SEARCH_MIN_QUERY_LENGTH: {
        id: 'TR_GUIDE_SEARCH_MIN_QUERY_LENGTH',
        defaultMessage: 'Type at least {count} characters to search.',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS',
        defaultMessage: 'Keyboard shortcuts',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_GENERAL: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_GENERAL',
        defaultMessage: 'General',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_FIND: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_FIND',
        defaultMessage: 'Find in page',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_OPEN_GUIDE: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_OPEN_GUIDE',
        defaultMessage: 'Open/close guide',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_PASSPHRASE: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_PASSPHRASE',
        defaultMessage: 'Open passphrase wallet',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_SWITCH_DEVICE: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_SWITCH_DEVICE',
        defaultMessage: 'Open wallet switcher',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_SETTINGS: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_SETTINGS',
        defaultMessage: 'Open settings',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_LOCK_APP: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_LOCK_APP',
        defaultMessage: 'Lock app',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_SWITCH_ACCOUNT: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_SWITCH_ACCOUNT',
        defaultMessage: 'Switch to account 1–9',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_SEND: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_SEND',
        defaultMessage: 'Send',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_RECEIVE: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_RECEIVE',
        defaultMessage: 'Receive',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_SWAP: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_SWAP',
        defaultMessage: 'Swap',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_BUY: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_BUY',
        defaultMessage: 'Buy',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_SELL: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_SELL',
        defaultMessage: 'Sell',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_EARN: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_EARN',
        defaultMessage: 'Earn',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_NETWORKS: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_NETWORKS',
        defaultMessage: 'Networks',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_ACTIVITY: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_ACTIVITY',
        defaultMessage: 'Activity',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_SECURITY: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_SECURITY',
        defaultMessage: 'Security',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_ADD_ACCOUNT: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_ADD_ACCOUNT',
        defaultMessage: 'Add account',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_DASHBOARD: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_DASHBOARD',
        defaultMessage: 'Open dashboard',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_PREV_ACCOUNT: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_PREV_ACCOUNT',
        defaultMessage: 'Previous account',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_NEXT_ACCOUNT: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_NEXT_ACCOUNT',
        defaultMessage: 'Next account',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_OPEN_SHORTCUTS: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_OPEN_SHORTCUTS',
        defaultMessage: 'Open keyboard shortcuts',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_NAVIGATION: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_NAVIGATION',
        defaultMessage: 'Navigation',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_OTHER: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_OTHER',
        defaultMessage: 'Other',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_DEBUG_MODE: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_DEBUG_MODE',
        defaultMessage: 'Toggle debug mode',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_FOCUS_NEXT: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_FOCUS_NEXT',
        defaultMessage: 'Focus next element',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_FOCUS_PREVIOUS: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_FOCUS_PREVIOUS',
        defaultMessage: 'Focus previous element',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_CLOSE: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_CLOSE',
        defaultMessage: 'Close modal, drawer or guide',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_ACTIVATE: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_ACTIVATE',
        defaultMessage: 'Activate focused item',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_TOGGLE_THEME: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_TOGGLE_THEME',
        defaultMessage: 'Toggle dark/light theme',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_TOGGLE_BALANCES: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_TOGGLE_BALANCES',
        defaultMessage: 'Toggle balances',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_SEARCH_ACCOUNTS: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_SEARCH_ACCOUNTS',
        defaultMessage: 'Search accounts',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_WALLETS: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_WALLETS',
        defaultMessage: 'Wallets & accounts',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_DEBUG: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_DEBUG',
        defaultMessage: 'Debug',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_LANGUAGE_NEXT: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_LANGUAGE_NEXT',
        defaultMessage: 'Next language',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_LANGUAGE_PREV: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_LANGUAGE_PREV',
        defaultMessage: 'Previous language',
    },
    TR_GUIDE_KEYBOARD_SHORTCUTS_LANGUAGE_KEYS_SWITCH: {
        id: 'TR_GUIDE_KEYBOARD_SHORTCUTS_LANGUAGE_KEYS_SWITCH',
        defaultMessage: 'Switch language keys/values',
    },
    TR_GUIDE_VIEW_HEADLINE_LEARN_AND_DISCOVER: {
        id: 'TR_GUIDE_VIEW_HEADLINE_LEARN_AND_DISCOVER',
        defaultMessage: 'Help & Support',
    },
    TR_GUIDE_VIEW_HEADLINES_SUPPORT_FEEDBACK_SELECTION: {
        id: 'TR_GUIDE_VIEW_HEADLINES_SUPPORT_FEEDBACK_SELECTION',
        defaultMessage: 'Support & Feedback',
    },
    TR_GUIDE_VIEW_HEADLINE_HELP_US_IMPROVE: {
        id: 'TR_GUIDE_VIEW_HEADLINE_HELP_US_IMPROVE',
        defaultMessage: 'Help us improve',
    },
    TR_GUIDE_VIEW_HEADLINE_NEED_HELP: {
        id: 'TR_GUIDE_VIEW_HEADLINE_NEED_HELP',
        defaultMessage: 'Need more help?',
    },
    TR_GUIDE_VIEW_HEADLINE_REPORT_BUG: {
        id: 'TR_GUIDE_VIEW_HEADLINE_REPORT_BUG',
        defaultMessage: 'Report a bug',
    },
    TR_GUIDE_VIEW_HEADLINE_SUGGEST: {
        id: 'TR_GUIDE_VIEW_HEADLINE_SUGGEST',
        defaultMessage: 'Feedback',
    },
    TR_GUIDE_FEEDBACK_CATEGORY_HEADLINE: {
        id: 'TR_GUIDE_FEEDBACK_CATEGORY_HEADLINE',
        defaultMessage: 'Location in the app',
    },
    TR_GUIDE_FEEDBACK_BUG_TEXT_HEADLINE: {
        id: 'TR_GUIDE_FEEDBACK_BUG_TEXT_HEADLINE',
        defaultMessage: "What's the issue?",
    },
    TR_GUIDE_FEEDBACK_RATING_HEADLINE: {
        id: 'TR_GUIDE_FEEDBACK_RATING_HEADLINE',
        defaultMessage: 'Enjoying Trezor Suite?',
    },
    TR_GUIDE_FEEDBACK_SUGGESTION_TEXT_HEADLINE: {
        id: 'TR_GUIDE_FEEDBACK_SUGGESTION_TEXT_HEADLINE',
        defaultMessage: 'How can we improve?',
    },
    TR_GUIDE_FEEDBACK_SEND_REPORT: {
        id: 'TR_GUIDE_FEEDBACK_SEND_REPORT',
        defaultMessage: 'Submit',
    },
    TR_GUIDE_FEEDBACK_SYSTEM_INFO_NOTICE: {
        id: 'TR_GUIDE_FEEDBACK_SYSTEM_INFO_NOTICE',
        defaultMessage: 'Your basic system info will be shared anonymously',
    },
    TR_GUIDE_FEEDBACK_SENT: {
        id: 'TR_GUIDE_FEEDBACK_SENT',
        defaultMessage: 'The message has been sent. Thank you!',
    },
    TR_GUIDE_FEEDBACK_ERROR: {
        id: 'TR_GUIDE_FEEDBACK_ERROR',
        defaultMessage: 'A server error has occurred. Try again.',
    },
    TR_GUIDE_HELP_TITLE: {
        id: 'TR_GUIDE_HELP_TITLE',
        defaultMessage: 'Help',
    },
    TR_GUIDE_GUIDES_TITLE: {
        id: 'TR_GUIDE_GUIDES_TITLE',
        defaultMessage: 'Guides',
    },
    TR_ONBOARDING_STEP_WALLET: {
        id: 'TR_ONBOARDING_STEP_WALLET',
        defaultMessage: 'Wallet',
    },
    TR_ONBOARDING_FINAL_HEADING: {
        id: 'TR_ONBOARDING_FINAL_HEADING',
        defaultMessage: "You're all set",
    },
    TR_ONBOARDING_FINAL_DESCRIPTION: {
        id: 'TR_ONBOARDING_FINAL_DESCRIPTION',
        defaultMessage: 'Your {deviceName} is set up and ready for use.',
    },
    TR_ONBOARDING_FINAL_GO_TO_DASHBOARD: {
        id: 'TR_ONBOARDING_FINAL_GO_TO_DASHBOARD',
        defaultMessage: 'Go to Dashboard',
    },
    TR_ONBOARDING_CURRENT_VERSION: {
        id: 'TR_ONBOARDING_CURRENT_VERSION',
        defaultMessage: 'Current version',
    },
    TR_ONBOARDING_NEW_VERSION: {
        id: 'TR_ONBOARDING_NEW_VERSION',
        defaultMessage: 'Latest version',
    },
    TR_DEVICE_CONNECTED: {
        id: 'TR_DEVICE_CONNECTED',
        defaultMessage: 'Device connected',
    },
    TR_DEVICE_CONNECTED_WRONG_STATE: {
        id: 'TR_DEVICE_CONNECTED_WRONG_STATE',
        defaultMessage: 'Device detected in incorrect state',
    },
    TR_NEEDS_ATTENTION_INITIALIZE: {
        id: 'TR_NEEDS_ATTENTION_INITIALIZE',
        defaultMessage: "Your Trezor isn't set up.",
    },
    TR_DEVICE_CONNECTED_NEW_DEVICE_STATE: {
        id: 'TR_DEVICE_CONNECTED_NEW_DEVICE_STATE',
        defaultMessage: 'New device connected',
    },
    TR_DEVICE_CONNECTED_INITIAL_DEVICE_STATE: {
        id: 'TR_DEVICE_CONNECTED_INITIAL_DEVICE_STATE',
        defaultMessage: "Complete your Trezor's setup to continue",
    },
    TR_INITIAL_RECONNECT_DEVICE_TITLE: {
        id: 'TR_INITIAL_RECONNECT_DEVICE_TITLE',
        defaultMessage: 'Reconnect device',
    },
    TR_INITIAL_RECONNECT_DEVICE_DESCRIPTION: {
        id: 'TR_INITIAL_RECONNECT_DEVICE_DESCRIPTION',
        defaultMessage: 'Disconnect and reconnect your Trezor to continue.',
    },
    TR_DEVICE_CONNECTED_BOOTLOADER: {
        id: 'TR_DEVICE_CONNECTED_BOOTLOADER',
        defaultMessage: 'Device connected in bootloader mode',
    },
    TR_DEVICE_CONNECTED_BOOTLOADER_RECONNECT: {
        id: 'TR_DEVICE_CONNECTED_BOOTLOADER_RECONNECT',
        defaultMessage: 'In bootloader mode by mistake?',
    },
    TR_DEVICE_CONNECTED_BOOTLOADER_RECONNECT_IN_NORMAL_NO_BUTTON: {
        id: 'TR_DEVICE_CONNECTED_BOOTLOADER_RECONNECT_IN_NORMAL_NO_BUTTON',
        defaultMessage: 'Reconnect the device without touching any buttons.',
    },
    TR_DEVICE_CONNECTED_BOOTLOADER_RECONNECT_IN_NORMAL_NO_TOUCH: {
        id: 'TR_DEVICE_CONNECTED_BOOTLOADER_RECONNECT_IN_NORMAL_NO_TOUCH',
        defaultMessage: 'Reconnect the device without touching the screen.',
    },
    TR_DEVICE_CONNECTED_BOOTLOADER_RESTART_FROM_MENU: {
        id: 'TR_DEVICE_CONNECTED_BOOTLOADER_RESTART_FROM_MENU',
        defaultMessage: 'Go to the Trezor menu to restart your device.',
    },
    TR_DEVICE_CONNECTED_UNACQUIRED: {
        id: 'TR_DEVICE_CONNECTED_UNACQUIRED',
        defaultMessage: 'This Trezor is being used by another app',
    },
    TR_DEVICE_CONNECTED_UNACQUIRED_DESCRIPTION: {
        id: 'TR_DEVICE_CONNECTED_UNACQUIRED_DESCRIPTION',
        defaultMessage:
            'The app {transportSessionOwner} is currently using your Trezor. You can take control of your device if needed.',
    },
    TR_WIPE_OR_UPDATE: {
        id: 'TR_WIPE_OR_UPDATE',
        defaultMessage: 'Reset device or update firmware',
    },
    TR_WIPE_OR_UPDATE_DESCRIPTION: {
        id: 'TR_WIPE_OR_UPDATE_DESCRIPTION',
        defaultMessage: 'Go to <a>device settings</a>.',
    },
    TR_YOU_HAVE_CONNECTED: {
        id: 'TR_YOU_HAVE_CONNECTED',
        defaultMessage: "You've connected a",
    },
    TR_CONNECTED_DIFFERENT_DEVICE: {
        id: 'TR_CONNECTED_DIFFERENT_DEVICE',
        defaultMessage: 'Connected a different device?',
    },
    TR_ONBOARDING_SECURITY_CHECK: {
        id: 'TR_ONBOARDING_SECURITY_CHECK',
        defaultMessage: 'Security check',
        description:
            'Heading for an onboarding step where we ask the user to verify authenticity of his device',
    },
    TR_ONBOARDING_SECURITY_CHECK_SHOP: {
        id: 'TR_ONBOARDING_SECURITY_CHECK_SHOP',
        defaultMessage:
            'The device was bought from the official <shop>Trezor Shop</shop> or a <reseller>trusted reseller</reseller>.',
    },
    TR_ONBOARDING_SECURITY_CHECK_HOLOGRAM: {
        id: 'TR_ONBOARDING_SECURITY_CHECK_HOLOGRAM',
        defaultMessage: 'The <hologram>hologram</hologram> was intact before you removed it.',
    },
    TR_ONBOARDING_SECURITY_CHECK_PLASTIC_WRAP: {
        id: 'TR_ONBOARDING_SECURITY_CHECK_PLASTIC_WRAP',
        defaultMessage: 'The clear plastic wrap around the box had the Trezor logo printed on it.',
    },
    TR_ONBOARDING_SECURITY_CHECK_PACKAGE: {
        id: 'TR_ONBOARDING_SECURITY_CHECK_PACKAGE',
        defaultMessage: 'The packaging was intact, with no signs of tampering.',
    },
    TR_ONBOARDING_SECURITY_CHECK_CONFIRM_TOOLTIP: {
        id: 'TR_ONBOARDING_SECURITY_CHECK_CONFIRM_TOOLTIP',
        defaultMessage:
            'Complete these checks before setup to confirm your Trezor hasn’t been tampered with.',
        description: 'Tooltip on the disabled setup button until all security checks are confirmed',
    },
    TR_USED_TREZOR_BEFORE: {
        id: 'TR_USED_TREZOR_BEFORE',
        defaultMessage: 'Have you used this Trezor before?',
    },
    TR_ONBOARDING_SECURITY_CHECK_FIRMWARE_INSTALLED: {
        id: 'TR_ONBOARDING_SECURITY_CHECK_FIRMWARE_INSTALLED',
        description: 'Shown only if device has firmware already installed',
        defaultMessage: 'Firmware is already installed on this device.',
    },
    TR_ONBOARDING_SECURITY_CHECK_USED_BEFORE: {
        id: 'TR_ONBOARDING_SECURITY_CHECK_USED_BEFORE',
        description: 'Checkbox shown only if device has firmware already installed',
        defaultMessage: "Yes, I've used this Trezor before.",
    },
    TR_ONBOARDING_SECURITY_CHECK_FIRMWARE_CONFIRM_TOOLTIP: {
        id: 'TR_ONBOARDING_SECURITY_CHECK_FIRMWARE_CONFIRM_TOOLTIP',
        description:
            'Tooltip on the disabled continue button until the user confirms they have used the device with firmware already installed',
        defaultMessage: 'First confirm you’ve used this Trezor before.',
    },
    TR_I_HAVE_DOUBTS: {
        id: 'TR_I_HAVE_DOUBTS',
        defaultMessage: 'I have doubts',
    },
    TR_DEVICE_COMPROMISED_HEADING: {
        id: 'TR_DEVICE_COMPROMISED_HEADING',
        defaultMessage: 'Your device may have been compromised',
    },
    TR_DEVICE_COMPROMISED_TEXT: {
        id: 'TR_DEVICE_COMPROMISED_TEXT',
        defaultMessage:
            "Contact Trezor Support to figure out what's going on with your device and what to do next.",
    },
    TR_FAILED_VERIFY_DEVICE_HEADING: {
        id: 'TR_FAILED_VERIFY_DEVICE_HEADING',
        defaultMessage: "The verification process didn't finish",
    },
    TR_FAILED_VERIFY_DEVICE_TEXT: {
        id: 'TR_FAILED_VERIFY_DEVICE_TEXT',
        defaultMessage: "Your device firmware hash check couldn't be performed.",
    },
    TR_FAILED_VERIFY_DEVICE_AGAIN_TEXT: {
        id: 'TR_FAILED_VERIFY_DEVICE_AGAIN_TEXT',
        defaultMessage: 'Device firmware hash check failed multiple times.',
    },
    TR_DEVICE_COMPROMISED_ENTROPY_CHECK_TEXT: {
        id: 'TR_DEVICE_COMPROMISED_ENTROPY_CHECK_TEXT',
        defaultMessage: 'The security check (entropy verification) failed.',
    },
    TR_DEVICE_COMPROMISED_INVALID_ID_TEXT: {
        id: 'TR_DEVICE_COMPROMISED_INVALID_ID_TEXT',
        defaultMessage: 'The security check (ID validity check) failed.',
    },
    TR_DEVICE_COMPROMISED_INVARIABILITY_CHECK_FAILED_TEXT: {
        id: 'TR_DEVICE_COMPROMISED_INVARIABILITY_CHECK_FAILED_TEXT',
        defaultMessage: "Your Trezor's model or color appears to have been manipulated.",
    },
    TR_DEVICE_COMPROMISED_FW_HASH_CHECK_TEXT: {
        id: 'TR_DEVICE_COMPROMISED_FW_HASH_CHECK_TEXT',
        defaultMessage: 'Your device firmware hash check failed.',
    },
    TR_DEVICE_COMPROMISED_FW_HASH_CHECK_TAKES_TOO_LONG_TEXT: {
        id: 'TR_DEVICE_COMPROMISED_FW_HASH_CHECK_TAKES_TOO_LONG_TEXT',
        defaultMessage: 'Your device firmware hash check timed out.',
    },
    TR_DEVICE_COMPROMISED_FW_REVISION_CHECK_TEXT: {
        id: 'TR_DEVICE_COMPROMISED_FW_REVISION_CHECK_TEXT',
        defaultMessage: "Your Trezor's firmware authenticity check failed.",
    },
    TR_DEVICE_COMPROMISED_FIRMWARE_WONT_UPDATE_TEXT: {
        id: 'TR_DEVICE_COMPROMISED_FIRMWARE_WONT_UPDATE_TEXT',
        defaultMessage: 'Your Trezor rejected the firmware installation.',
    },
    TR_DEVICE_COMPROMISED_DEVICE_AUTHENTICITY_TEXT: {
        id: 'TR_DEVICE_COMPROMISED_DEVICE_AUTHENTICITY_TEXT',
        defaultMessage: 'Your device authenticity check failed.',
    },
    TR_PLAY_IT_SAFE: {
        id: 'TR_PLAY_IT_SAFE',
        defaultMessage: "Let's play it safe",
    },
    TR_DEVICE_COMPROMISED_TEXT_SOFT: {
        id: 'TR_DEVICE_COMPROMISED_TEXT_SOFT',
        defaultMessage:
            "Your Trezor's security is our top priority. Before using it, reach out to Trezor Support—they'll guide you through what to do next.",
    },
    TR_AVOID_USING_DEVICE: {
        id: 'TR_AVOID_USING_DEVICE',
        defaultMessage: 'Avoid using this device or sending any funds to it.',
    },
    TR_USE_CHAT: {
        id: 'TR_USE_CHAT',
        defaultMessage: 'Click below and use the <b>Chat</b> option on the Trezor Support page.',
    },
    TR_CONFIRM_PAIRING_TREZOR: {
        id: 'TR_CONFIRM_PAIRING_TREZOR',
        defaultMessage: 'Confirm pairing',
    },
    TR_CONNECT_YOUR_TREZOR: {
        id: 'TR_CONNECT_YOUR_TREZOR',
        defaultMessage: 'Connect your Trezor',
    },
    TR_CONNECT_YOUR_TREZOR_DESCRIPTION: {
        id: 'TR_CONNECT_YOUR_TREZOR_DESCRIPTION',
        defaultMessage: 'Select a device to connect.',
    },
    TR_CONFIRM_PAIRING_TREZOR_DESCRIPTION: {
        id: 'TR_CONFIRM_PAIRING_TREZOR_DESCRIPTION',
        defaultMessage: 'Confirm pairing using your Trezor.',
    },
    TR_DISCONNECT_YOUR_TREZOR: {
        id: 'TR_DISCONNECT_YOUR_TREZOR',
        defaultMessage: 'Reconnect your device',
    },
    TR_CONTACT_TREZOR_SUPPORT: {
        id: 'TR_CONTACT_TREZOR_SUPPORT',
        defaultMessage: 'Contact Trezor Support',
    },
    TR_LETS_CHECK_YOUR_DEVICE: {
        id: 'TR_LETS_CHECK_YOUR_DEVICE',
        defaultMessage: "Let's check your device",
    },
    TR_CHECKING_YOUR_DEVICE: {
        id: 'TR_CHECKING_YOUR_DEVICE',
        defaultMessage: 'Checking your device',
    },
    TR_AUTHENTICATE_DEVICE_DESCRIPTION: {
        id: 'TR_AUTHENTICATE_DEVICE_DESCRIPTION',
        defaultMessage: 'We just want to make sure that your Trezor is genuine.',
    },
    TR_DEVICE_AUTHENTICITY_ITEM_1: {
        id: 'TR_DEVICE_AUTHENTICITY_ITEM_1',
        defaultMessage:
            "This check is essential to ensure your device's reliability, integrity, and secure use.",
    },
    TR_DEVICE_AUTHENTICITY_ITEM_2: {
        id: 'TR_DEVICE_AUTHENTICITY_ITEM_2',
        defaultMessage:
            'This confirms that the secure hardware inside your device is genuine and from Trezor.',
    },
    TR_DEVICE_AUTHENTICITY_ITEM_3: {
        id: 'TR_DEVICE_AUTHENTICITY_ITEM_3',
        defaultMessage:
            "Once your device has passed this check and been verified, you're ready to Trezor with confidence.",
    },
    TR_START_CHECK: {
        id: 'TR_START_CHECK',
        defaultMessage: 'Start',
    },
    TR_CONGRATS: {
        id: 'TR_CONGRATS',
        defaultMessage: 'Your Trezor is genuine',
    },
    TR_DEVICE_AUTHENTICITY_SUCCESS_DESCRIPTION: {
        id: 'TR_DEVICE_AUTHENTICITY_SUCCESS_DESCRIPTION',
        defaultMessage: 'You can now be sure that your {deviceName} is safe to use.',
    },
    TR_CHECK_DEVICE_ORIGIN_TITLE: {
        id: 'TR_CHECK_DEVICE_ORIGIN_TITLE',
        defaultMessage: 'Check device',
    },
    TR_CHECK_DEVICE_ORIGIN_DESCRIPTION: {
        id: 'TR_CHECK_DEVICE_ORIGIN_DESCRIPTION',
        defaultMessage:
            "Verify your Trezor to ensure its security and confirm the chip's authenticity.",
    },
    TR_CHECK_ORIGIN: {
        id: 'TR_CHECK_ORIGIN',
        defaultMessage: 'Check device',
    },
    TR_DEVICE_AUTHENTICITY_OPT_OUT_TITLE: {
        id: 'TR_DEVICE_AUTHENTICITY_OPT_OUT_TITLE',
        defaultMessage: 'Device authenticity check',
    },
    TR_DEVICE_AUTHENTICITY_OPT_OUT_TITLE_DISABLED: {
        id: 'TR_DEVICE_AUTHENTICITY_OPT_OUT_TITLE_DISABLED',
        defaultMessage: 'Device authenticity check',
    },
    TR_DEVICE_AUTHENTICITY_OPT_OUT_DESCRIPTION: {
        id: 'TR_DEVICE_AUTHENTICITY_OPT_OUT_DESCRIPTION',
        defaultMessage:
            'Checks that your connected device is a genuine Trezor before you use it in Trezor Suite.',
    },
    TR_DEVICE_AUTHENTICITY_OPT_OUT_DESCRIPTION_DISABLED: {
        id: 'TR_DEVICE_AUTHENTICITY_OPT_OUT_DESCRIPTION_DISABLED',
        defaultMessage:
            'Device authenticity check is turned off. Trezor Suite won’t verify your device. A fake or tampered device could connect without warning. We recommend turning it on.',
    },
    TR_NOT_SUPPORTED_ON_THIS_DEVICE: {
        id: 'TR_NOT_SUPPORTED_ON_THIS_DEVICE',
        defaultMessage: 'Not supported on this device.',
    },
    TR_DEVICE_AUTHENTICITY_OPT_OUT_BUTTON: {
        id: 'TR_DEVICE_AUTHENTICITY_OPT_OUT_BUTTON',
        defaultMessage: 'Turn off',
    },
    TR_DEVICE_AUTHENTICITY_OPT_OUT_BUTTON_DISABLED: {
        id: 'TR_DEVICE_AUTHENTICITY_OPT_OUT_BUTTON_DISABLED',
        defaultMessage: 'Turn on',
    },
    TR_DEVICE_AUTHENTICITY_OPT_OUT_MODAL_TITLE: {
        id: 'TR_DEVICE_AUTHENTICITY_OPT_OUT_MODAL_TITLE',
        defaultMessage: 'Device authenticity check',
    },
    TR_DEVICE_AUTHENTICITY_OPT_OUT_MODAL_BUTTON: {
        id: 'TR_DEVICE_AUTHENTICITY_OPT_OUT_MODAL_BUTTON',
        defaultMessage: 'Turn off',
    },
    TR_DEVICE_AUTHENTICITY_OPT_OUT_MODAL_CHECKBOX_TITLE: {
        id: 'TR_DEVICE_AUTHENTICITY_OPT_OUT_MODAL_CHECKBOX_TITLE',
        defaultMessage: "I've read and understood the above.",
    },
    TR_DEVICE_AUTHENTICITY_OPT_OUT_MODAL_DESCRIPTION_1: {
        id: 'TR_DEVICE_AUTHENTICITY_OPT_OUT_MODAL_DESCRIPTION_1',
        defaultMessage:
            "Only turn off the device authenticity check if you're fully aware of what you're doing and have clear reasons for doing so. If you're uncertain, contact Trezor Support for assistance.",
    },
    TR_DEVICE_AUTHENTICITY_OPT_OUT_MODAL_DESCRIPTION_2: {
        id: 'TR_DEVICE_AUTHENTICITY_OPT_OUT_MODAL_DESCRIPTION_2',
        defaultMessage:
            "Don't turn off this feature unless your device has successfully passed the device authenticity check before. Using an unverified device may lead to the loss of your funds.",
    },
    TR_DEVICE_AUTHENTICITY_OPT_OUT_MODAL_DESCRIPTION_3: {
        id: 'TR_DEVICE_AUTHENTICITY_OPT_OUT_MODAL_DESCRIPTION_3',
        defaultMessage:
            'Trezor Support will never ask you to turn off the device authenticity check. This feature has been designed to ensure your security.',
    },
    TR_DEVICE_FIRMWARE_REVISION_CHECK_TITLE: {
        id: 'TR_DEVICE_FIRMWARE_REVISION_CHECK_TITLE',
        defaultMessage: 'Firmware authenticity check',
    },
    TR_DEVICE_FIRMWARE_REVISION_CHECK_TITLE_DISABLED: {
        id: 'TR_DEVICE_FIRMWARE_REVISION_CHECK_TITLE_DISABLED',
        defaultMessage: 'Firmware authenticity check',
    },
    TR_DEVICE_FIRMWARE_REVISION_CHECK_DESCRIPTION: {
        id: 'TR_DEVICE_FIRMWARE_REVISION_CHECK_DESCRIPTION',
        defaultMessage:
            'Checks that your Trezor is using genuine Trezor firmware before you use it in Trezor Suite.',
    },
    TR_DEVICE_FIRMWARE_REVISION_CHECK_DESCRIPTION_DISABLED: {
        id: 'TR_DEVICE_FIRMWARE_REVISION_CHECK_DESCRIPTION_DISABLED',
        defaultMessage:
            'Firmware authenticity check is turned off. Trezor Suite won’t verify your firmware. Modified or unofficial firmware could run without warning. We recommend turning this check on.',
    },
    TR_DEVICE_FIRMWARE_REVISION_CHECK_BUTTON: {
        id: 'TR_DEVICE_FIRMWARE_REVISION_CHECK_BUTTON',
        defaultMessage: 'Turn off',
    },
    TR_DEVICE_FIRMWARE_REVISION_CHECK_BUTTON_DISABLED: {
        id: 'TR_DEVICE_FIRMWARE_REVISION_CHECK_BUTTON_DISABLED',
        defaultMessage: 'Turn on',
    },
    TR_DEVICE_FIRMWARE_REVISION_CHECK_MODAL_TITLE: {
        id: 'TR_DEVICE_FIRMWARE_REVISION_CHECK_MODAL_TITLE',
        defaultMessage: 'Firmware authenticity check',
    },
    TR_DEVICE_FIRMWARE_REVISION_CHECK_MODAL_BUTTON: {
        id: 'TR_DEVICE_FIRMWARE_REVISION_CHECK_MODAL_BUTTON',
        defaultMessage: 'Turn off',
    },
    TR_DEVICE_FIRMWARE_REVISION_CHECK_MODAL_DESCRIPTION_1: {
        id: 'TR_DEVICE_FIRMWARE_REVISION_CHECK_MODAL_DESCRIPTION_1',
        defaultMessage:
            'Turn off firmware authenticity check only if you fully understand the risks and have a valid reason. If unsure, contact Trezor Support for help.',
    },
    TR_DEVICE_FIRMWARE_REVISION_CHECK_MODAL_DESCRIPTION_2: {
        id: 'TR_DEVICE_FIRMWARE_REVISION_CHECK_MODAL_DESCRIPTION_2',
        defaultMessage:
            'Only continue if your Trezor has successfully passed this check before. Using an unverified device could result in the loss of your funds.',
    },
    TR_DEVICE_FIRMWARE_REVISION_CHECK_MODAL_DESCRIPTION_3: {
        id: 'TR_DEVICE_FIRMWARE_REVISION_CHECK_MODAL_DESCRIPTION_3',
        defaultMessage:
            'Trezor Support will never ask you to turn off the firmware authenticity check. This feature is designed to protect your security.',
    },
    TR_FIRMWARE_REVISION_CHECK_FAILED: {
        id: 'TR_FIRMWARE_REVISION_CHECK_FAILED',
        defaultMessage: 'Firmware authenticity check failed. Your Trezor may be counterfeit.',
    },
    TR_DEVICE_FIRMWARE_REVISION_CHECK_UNABLE_TO_PERFORM: {
        id: 'TR_DEVICE_FIRMWARE_REVISION_CHECK_UNABLE_TO_PERFORM',
        defaultMessage:
            "Firmware authenticity check couldn't be performed. Connect to the internet to verify your firmware version.",
    },
    TR_FIRMWARE_REVISION_CHECK_OTHER_ERROR: {
        id: 'TR_FIRMWARE_REVISION_CHECK_OTHER_ERROR',
        defaultMessage: "Firmware authenticity check couldn't be performed.",
    },
    TR_DEVICE_FIRMWARE_HASH_CHECK_HASH_MISMATCH: {
        id: 'TR_DEVICE_FIRMWARE_HASH_CHECK_HASH_MISMATCH',
        defaultMessage: 'Your device firmware hash check failed. Your Trezor might be counterfeit.',
    },
    TR_DEVICE_FIRMWARE_HASH_TAKES_TOO_LONG: {
        id: 'TR_DEVICE_FIRMWARE_HASH_TAKES_TOO_LONG',
        defaultMessage:
            'Your device firmware hash check has timed out. Your Trezor might be counterfeit.',
    },
    TR_DEVICE_FIRMWARE_HASH_CHECK_OTHER_ERROR: {
        id: 'TR_DEVICE_FIRMWARE_HASH_CHECK_OTHER_ERROR',
        defaultMessage:
            "Failed to verify device. Reconnect your Trezor and try again. Don't send any funds until the issue is resolved. If the issue persists, contact Trezor Support.",
    },
    TR_DEVICE_FIRMWARE_HASH_CHECK_OTHER_ERROR_AGAIN: {
        id: 'TR_DEVICE_FIRMWARE_HASH_CHECK_OTHER_ERROR_AGAIN',
        defaultMessage: 'Verification failed multiple times. Your Trezor might not be genuine.',
    },
    TR_FIRMWARE_INSTALLATION_PROGRESS_CHECK_HEADING: {
        id: 'TR_FIRMWARE_INSTALLATION_PROGRESS_CHECK_HEADING',
        defaultMessage: 'Check the displayed message on your Trezor Model One',
    },
    TR_FIRMWARE_INSTALLATION_PROGRESS_CHECK_TEXT_BEFORE_IMAGE: {
        id: 'TR_FIRMWARE_INSTALLATION_PROGRESS_CHECK_TEXT_BEFORE_IMAGE',
        defaultMessage: 'Your Trezor Model One should display this screen:',
    },
    TR_FIRMWARE_INSTALLATION_PROGRESS_CHECK_TEXT_AFTER_IMAGE: {
        id: 'TR_FIRMWARE_INSTALLATION_PROGRESS_CHECK_TEXT_AFTER_IMAGE',
        defaultMessage: 'Do you see this message?',
    },
    TR_FIRMWARE_INSTALLATION_PROGRESS_CHECK_NO_BUTTON: {
        id: 'TR_FIRMWARE_INSTALLATION_PROGRESS_CHECK_NO_BUTTON',
        defaultMessage: 'I see something else',
    },
    TR_FIRMWARE_INSTALLATION_PROGRESS_CHECK_YES_BUTTON: {
        id: 'TR_FIRMWARE_INSTALLATION_PROGRESS_CHECK_YES_BUTTON',
        defaultMessage: 'Yes, I see it',
    },
    TR_WHAT_DATA_WE_COLLECT: {
        id: 'TR_WHAT_DATA_WE_COLLECT',
        defaultMessage: 'What data do we collect?',
    },
    TR_ONBOARDING_TROUBLESHOOTING_FAILED: {
        id: 'TR_ONBOARDING_TROUBLESHOOTING_FAILED',
        defaultMessage: 'Still not working?',
        description:
            "If troubleshooting steps for connecting a device in Onboarding didn't do the trick there is at the end link to contact a support",
    },
    TR_STILL_DONT_SEE_YOUR_TREZOR: {
        id: 'TR_STILL_DONT_SEE_YOUR_TREZOR',
        defaultMessage: "Don't see your Trezor?",
    },
    TR_TREZOR_NEEDS_TO_BE_IN_PAIRING_MODE: {
        id: 'TR_TREZOR_NEEDS_TO_BE_IN_PAIRING_MODE',
        defaultMessage: 'Turn on pairing mode on your Trezor',
    },
    TR_WINDOW_WILL_CLOSE_WHEN_TREZOR_IS_PAIRED: {
        id: 'TR_WINDOW_WILL_CLOSE_WHEN_TREZOR_IS_PAIRED',
        defaultMessage: 'This window will close automatically once your Trezor is paired.',
    },
    TR_STILL_NOT_WORKING: {
        id: 'TR_STILL_NOT_WORKING',
        defaultMessage: 'Still not working',
    },
    TR_TROUBLE_SHOOTING_TIPS: {
        id: 'TR_TROUBLE_SHOOTING_TIPS',
        defaultMessage: 'Troubleshooting tips',
    },
    TR_TROUBLE_SHOOTING_BLUETOOTH: {
        id: 'TR_TROUBLE_SHOOTING_BLUETOOTH',
        defaultMessage: 'Troubleshooting Bluetooth',
    },
    TR_TROUBLESHOOTING_TIP_BROWSER_WEBUSB_TITLE: {
        defaultMessage: 'Use a Chromium-based browser',
        id: 'TR_TROUBLESHOOTING_TIP_BROWSER_WEBUSB_TITLE',
    },
    TR_TROUBLESHOOTING_TIP_BROWSER_WEBUSB_DESCRIPTION: {
        defaultMessage:
            'Only Chromium-based browsers currently allow direct communication with USB devices.',
        id: 'TR_TROUBLESHOOTING_TIP_BROWSER_WEBUSB_DESCRIPTION',
    },
    TR_TROUBLESHOOTING_TIP_UNREADABLE_HID_TITLE: {
        defaultMessage: 'It appears that you may be using an older Trezor model.',
        id: 'TR_TROUBLESHOOTING_TIP_UNREADABLE_HID_TITLE',
    },
    TR_TROUBLESHOOTING_TIP_UNREADABLE_HID_DESCRIPTION: {
        defaultMessage:
            'If you last updated your device firmware in 2019 or earlier, follow the instructions in <a>this Knowledge Base article</a>',
        id: 'TR_TROUBLESHOOTING_TIP_UNREADABLE_HID_DESCRIPTION',
    },
    TR_TROUBLESHOOTING_TIP_SUITE_DESKTOP_DESCRIPTION: {
        id: 'TR_TROUBLESHOOTING_TIP_SUITE_DESKTOP_DESCRIPTION',
        defaultMessage: 'Run the  <a>Trezor Suite</a> desktop app',
    },
    TR_TROUBLESHOOTING_TIP_UDEV_INSTALL_DESCRIPTION: {
        id: 'TR_TROUBLESHOOTING_TIP_UDEV_INSTALL_DESCRIPTION',
        defaultMessage:
            'Try installing <a>udev rules</a>. Make sure they are saved to the desktop before opening.',
    },
    TR_TROUBLESHOOTING_CLOSE_TABS: {
        defaultMessage: 'Close other tabs and windows that might be using your Trezor',
        id: 'TR_TROUBLESHOOTING_CLOSE_TABS',
    },
    TR_TROUBLESHOOTING_CLOSE_TABS_DESCRIPTION: {
        defaultMessage: 'After closing other tabs and windows, try refreshing this page.',
        id: 'TR_TROUBLESHOOTING_CLOSE_TABS_DESCRIPTION',
    },
    TR_TROUBLESHOOTING_CLOSE_TABS_DESCRIPTION_DESKTOP: {
        defaultMessage:
            'After closing other browser tabs and windows, try quitting and reopening Trezor Suite.',
        id: 'TR_TROUBLESHOOTING_CLOSE_TABS_DESCRIPTION_DESKTOP',
    },
    TR_TROUBLESHOOTING_TIP_CABLE_TITLE: {
        id: 'TR_TROUBLESHOOTING_TIP_CABLE_TITLE',
        defaultMessage: 'Use a different USB data cable.',
    },
    TR_TROUBLESHOOTING_TIP_DIFFERENT_COMPUTER_TITLE: {
        id: 'TR_TROUBLESHOOTING_TIP_DIFFERENT_COMPUTER_TITLE',
        defaultMessage: 'Connect your Trezor to a different mobile device or computer.',
    },
    TR_TROUBLESHOOTING_TIP_RESTART_COMPUTER_TITLE: {
        id: 'TR_TROUBLESHOOTING_TIP_RESTART_COMPUTER_TITLE',
        defaultMessage: 'Restart your computer',
    },
    TR_TROUBLESHOOTING_TIP_RESTART_COMPUTER_DESCRIPTION: {
        id: 'TR_TROUBLESHOOTING_TIP_RESTART_COMPUTER_DESCRIPTION',
        defaultMessage:
            'Restarting your computer may fix the communication issue between Trezor Suite and your Trezor.',
    },
    TR_SEEDLESS_SETUP_IS_NOT_SUPPORTED_TITLE: {
        id: 'TR_SEEDLESS_SETUP_IS_NOT_SUPPORTED_TITLE',
        defaultMessage: "Seedless setup isn't supported in Trezor Suite",
    },
    TR_ONBOARDING_CLICK_TO_CONFIRM: {
        id: 'TR_ONBOARDING_CLICK_TO_CONFIRM',
        defaultMessage:
            "Click to confirm you've carefully read and fully understood the instructions in each box below.",
    },
    TR_SEEDLESS_SETUP_IS_NOT_SUPPORTED_DESCRIPTION: {
        id: 'TR_SEEDLESS_SETUP_IS_NOT_SUPPORTED_DESCRIPTION',
        defaultMessage:
            "Devices set up in seedless mode can't access Trezor Suite to prevent irreversible asset loss, which can occur if the device is used incorrectly.",
    },
    TR_FORMAT: {
        id: 'TR_FORMAT',
        defaultMessage: 'Format',
    },
    TR_FORMAT_TOOLTIP: {
        id: 'TR_FORMAT_TOOLTIP',
        defaultMessage:
            '<FormatDescription> <span>Trezor</span> – standard signature format according to BIP137 </FormatDescription> <FormatDescription> <span>Electrum</span> – compatibility signature format </FormatDescription>',
    },
    TR_BIP_SIG_FORMAT: {
        id: 'TR_BIP_SIG_FORMAT',
        defaultMessage: 'Trezor',
    },
    TR_COMPATIBILITY_SIG_FORMAT: {
        id: 'TR_COMPATIBILITY_SIG_FORMAT',
        defaultMessage: 'Electrum',
    },
    TR_VERIFIED_MESSAGE_BADGE: {
        id: 'TR_VERIFIED_MESSAGE_BADGE',
        defaultMessage: 'Message verified',
        description: 'Badge shown in the Sign and Verify form after a signature was verified',
    },
    TR_VERIFICATION_FAILED_BADGE: {
        id: 'TR_VERIFICATION_FAILED_BADGE',
        defaultMessage: 'Verification failed',
        description:
            'Badge shown in the Sign and Verify form when a signature did not match the message',
    },
    TR_CLEAR: {
        id: 'TR_CLEAR',
        defaultMessage: 'Clear',
        description: 'Button resetting the Sign and Verify form after signing or verifying',
    },
    TR_ACCOUNT_TYPE_SHELLEY: {
        defaultMessage: 'Shelley',
        id: 'TR_ACCOUNT_TYPE_SHELLEY',
    },
    TR_DISCOVERY_WARNING_TITLE: {
        id: 'TR_DISCOVERY_WARNING_TITLE',
        defaultMessage: 'Trezor discovery',
    },
    TR_DISCOVERY_WARNING_DESCRIPTION: {
        id: 'TR_DISCOVERY_WARNING_DESCRIPTION',
        defaultMessage: 'Just a moment.',
    },
    TR_EARN_STAKING_DETAIL_SOL_REWARD_DELAY: {
        id: 'TR_EARN_STAKING_DETAIL_SOL_REWARD_DELAY',
        defaultMessage: 'Your latest reward may take a little longer to appear here.',
    },
    TR_STAKING_STAKE_ADDRESS: {
        id: 'TR_STAKING_STAKE_ADDRESS',
        defaultMessage: 'Your stake address',
    },
    TR_STAKING_ESTIMATED_GAINS: {
        id: 'TR_STAKING_ESTIMATED_GAINS',
        defaultMessage: 'Estimated rewards',
    },
    TR_STAKING_ONCE_YOU_CONFIRM: {
        id: 'TR_STAKING_ONCE_YOU_CONFIRM',
        defaultMessage: 'Staking timeline',
    },
    TR_STAKE_ON_EVERSTAKE: {
        id: 'TR_STAKE_ON_EVERSTAKE',
        defaultMessage: 'Stake {symbol} on Everstake?',
    },
    TR_CLAIM_FROM_EVERSTAKE: {
        id: 'TR_CLAIM_FROM_EVERSTAKE',
        defaultMessage: 'Claim {symbol} from Everstake?',
    },
    TR_CLAIM_FROM_STAKE_ACCOUNT: {
        id: 'TR_CLAIM_FROM_STAKE_ACCOUNT',
        defaultMessage: 'Claim {symbol} from stake account?',
    },
    TR_UNSTAKE_FROM_EVERSTAKE: {
        id: 'TR_UNSTAKE_FROM_EVERSTAKE',
        defaultMessage: 'Unstake {symbol} from Everstake?',
    },
    TR_UNSTAKE_FROM_STAKE_ACCOUNT: {
        id: 'TR_UNSTAKE_FROM_STAKE_ACCOUNT',
        defaultMessage: 'Unstake {symbol} from stake account?',
    },
    TR_TX_WITHDRAWAL: {
        id: 'TR_TX_WITHDRAWAL',
        defaultMessage: 'Withdrawal',
        description: 'Label for withdrawal amount in transaction detail',
    },
    TR_TX_DEPOSIT: {
        id: 'TR_TX_DEPOSIT',
        defaultMessage: 'Deposit',
        description: 'Label for a deposit amount in transaction detail',
    },
    TR_EARN_EARNING_BALANCE: {
        id: 'TR_EARN_EARNING_BALANCE',
        defaultMessage: 'Earning balance',
    },
    TR_EARN_NO_POSITIONS: {
        id: 'TR_EARN_NO_POSITIONS',
        defaultMessage: 'No positions',
    },
    TR_EARN_ACTIVE_POSITIONS: {
        id: 'TR_EARN_ACTIVE_POSITIONS',
        defaultMessage: '{count, plural, one {# active position} other {# active positions}}',
    },
    TR_EARN_POSITIONS_BREAKDOWN: {
        id: 'TR_EARN_POSITIONS_BREAKDOWN',
        defaultMessage: 'Positions breakdown',
    },
    TR_EARN_MY_POSITIONS: {
        id: 'TR_EARN_MY_POSITIONS',
        defaultMessage: 'My positions',
    },
    TR_EARN_MY_POSITIONS_EMPTY_DESCRIPTION: {
        id: 'TR_EARN_MY_POSITIONS_EMPTY_DESCRIPTION',
        defaultMessage: 'Stake or deposit into a vault to see your positions here.',
    },
    TR_EARN_MY_POSITIONS_GO_TO_EARN: {
        id: 'TR_EARN_MY_POSITIONS_GO_TO_EARN',
        defaultMessage: 'Go to Earn',
    },
    TR_EARN_MY_POSITIONS_FAILED_TO_LOAD: {
        id: 'TR_EARN_MY_POSITIONS_FAILED_TO_LOAD',
        defaultMessage: 'Failed to load positions',
    },
    TR_EARN_MY_POSITIONS_FAILED_TO_REFRESH: {
        id: 'TR_EARN_MY_POSITIONS_FAILED_TO_REFRESH',
        defaultMessage: "Couldn't refresh positions. The amounts shown may be out of date.",
    },
    TR_EARN_AMOUNT_STAKED_INSTANTLY: {
        id: 'TR_EARN_AMOUNT_STAKED_INSTANTLY',
        defaultMessage: '{amount} {symbol} staked instantly',
    },
    TR_EARN_AMOUNT_UNSTAKED_INSTANTLY: {
        id: 'TR_EARN_AMOUNT_UNSTAKED_INSTANTLY',
        defaultMessage: '{amount} {symbol} unstaked instantly',
    },
    TR_EARN_INSTANTLY_STAKED: {
        id: 'TR_EARN_INSTANTLY_STAKED',
        defaultMessage:
            "You've instantly staked {amount} {symbol}. {days, plural, =0 {} one {The remaining {symbol} will be staked within # day.} other {The remaining {symbol} will be staked within # days.}}",
    },
    TR_EARN_INSTANTLY_UNSTAKED_WITH_DAYS: {
        id: 'TR_EARN_INSTANTLY_UNSTAKED_WITH_DAYS',
        defaultMessage:
            "You've received {amount} {symbol} instantly. {days, plural, =0 {} one {The remainder is paid out within # day.} other {The remainder is paid out within # days.}}",
    },
    TR_EARN_STAKING_GETTING_READY: {
        id: 'TR_EARN_STAKING_GETTING_READY',
        defaultMessage: 'Time it takes to stake your {networkDisplaySymbol}',
    },
    TR_EARN_REWARDS_ARE_RESTAKED: {
        id: 'TR_EARN_REWARDS_ARE_RESTAKED',
        defaultMessage: 'Rewards are automatically restaked',
    },
    TR_EARN_STAKING_CONSOLIDATING_FUNDS: {
        id: 'TR_EARN_STAKING_CONSOLIDATING_FUNDS',
        defaultMessage: 'Time it takes to unstake your {networkDisplaySymbol}',
    },
    TR_EARN_YOUR_UNSTAKED_FUNDS: {
        id: 'TR_EARN_YOUR_UNSTAKED_FUNDS',
        defaultMessage: 'Your unstaked {networkDisplaySymbol} is ready',
    },
    TR_EARN_CLAIM_REWARDS_LABEL: {
        id: 'TR_EARN_CLAIM_REWARDS_LABEL',
        defaultMessage: 'Available bonus rewards',
    },
    TR_EARN_CLAIM_REWARDS_BUTTON: {
        id: 'TR_EARN_CLAIM_REWARDS_BUTTON',
        defaultMessage: 'Claim',
    },
    TR_EARN_CLAIM_REWARDS_SUMMARY: {
        id: 'TR_EARN_CLAIM_REWARDS_SUMMARY',
        defaultMessage: '{amount}<text>in</text>{tokens}',
    },
    TR_EARN_CLAIM_REWARDS_SUMMARY_WITH_ACCOUNTS: {
        id: 'TR_EARN_CLAIM_REWARDS_SUMMARY_WITH_ACCOUNTS',
        defaultMessage: '{amount}<text>in</text>{tokens}<text>across</text>{accounts}',
    },
    TR_EARN_CLAIM_REWARDS_TOKENS_COUNT: {
        id: 'TR_EARN_CLAIM_REWARDS_TOKENS_COUNT',
        defaultMessage: '{tokens, plural, one {# token} other {# tokens}}',
    },
    TR_EARN_CLAIM_REWARDS_ACCOUNTS_COUNT: {
        id: 'TR_EARN_CLAIM_REWARDS_ACCOUNTS_COUNT',
        defaultMessage: '{accounts, plural, one {# account} other {# accounts}}',
    },
    TR_STAKE_REGISTRATION_DEPOSIT: {
        id: 'TR_STAKE_REGISTRATION_DEPOSIT',
        defaultMessage: 'Registration deposit',
    },
    TR_STAKE_RETURNED_TO_ACCOUNT_WHEN_UNSTAKE: {
        id: 'TR_STAKE_RETURNED_TO_ACCOUNT_WHEN_UNSTAKE',
        defaultMessage: 'Returned to account when you unstake',
    },
    TR_STAKE_FUNDS_WARNING: {
        id: 'TR_STAKE_FUNDS_WARNING',
        defaultMessage:
            'Your {networkDisplaySymbol} stays in your account while staked. You can send, swap, or spend it anytime.',
    },
    TR_STAKE_NOT_ENOUGH_FUNDS_WARNING: {
        id: 'TR_STAKE_NOT_ENOUGH_FUNDS_WARNING',
        defaultMessage:
            "You don't have enough {networkDisplaySymbol} to cover the registration deposit and network fee.",
    },
    TR_ERROR_CARDANO_DELEGATE: {
        id: 'TR_ERROR_CARDANO_DELEGATE',
        defaultMessage: "Amount isn't enough",
    },
    TR_ERROR_CARDANO_WITHDRAWAL: {
        id: 'TR_ERROR_CARDANO_WITHDRAWAL',
        defaultMessage: "Amount isn't enough",
    },
    TR_CARDANO_TREZOR_AMOUNT_HEADLINE: {
        id: 'TR_CARDANO_TREZOR_AMOUNT_HEADLINE',
        defaultMessage: 'Trezor amount',
    },
    TR_CARDANO_FINGERPRINT_HEADLINE: {
        id: 'TR_CARDANO_FINGERPRINT_HEADLINE',
        defaultMessage: 'Fingerprint',
    },
    TR_EXCEEDS_MAX: {
        id: 'TR_EXCEEDS_MAX',
        defaultMessage: 'Exceeds max length',
    },
    FAILED_TO_ENABLE_TOR: {
        id: 'FAILED_TO_ENABLE_TOR',
        defaultMessage: 'Failed to enable Tor',
    },
    FAILED_TO_DISABLE_TOR: {
        id: 'FAILED_TO_DISABLE_TOR',
        defaultMessage: 'Failed to disable Tor',
    },
    TR_TO_SATOSHIS: {
        id: 'TR_TO_SATOSHIS',
        defaultMessage: 'To sats',
    },
    TR_TO_BTC: {
        id: 'TR_TO_BTC',
        defaultMessage: 'To BTC',
    },
    TR_BTC_UNITS: {
        id: 'TR_BTC_UNITS',
        defaultMessage: 'Bitcoin units',
    },
    TR_FAILED: {
        id: 'TR_FAILED',
        defaultMessage: 'Failed',
    },
    TR_ENABLING_TOR: {
        id: 'TR_ENABLING_TOR',
        defaultMessage: 'Enabling Tor...',
    },
    TR_ENABLING_TOR_FAILED: {
        id: 'TR_ENABLING_TOR_FAILED',
        defaultMessage: 'Tor failed to enable',
    },
    TR_DISABLING_TOR: {
        id: 'TR_DISABLING_TOR',
        defaultMessage: 'Disabling Tor',
    },
    TR_TOR_IS_SLOW_MESSAGE: {
        id: 'TR_TOR_IS_SLOW_MESSAGE',
        defaultMessage: 'Tor is connecting to the network.<br></br>Hang in there.',
    },
    TR_CUSTOM_FIRMWARE_GITHUB: {
        id: 'TR_CUSTOM_FIRMWARE_GITHUB',
        defaultMessage: 'Find all official releases on',
    },
    TR_DEVICE_AUTHENTICITY_SUCCESS: {
        id: 'TR_DEVICE_AUTHENTICITY_SUCCESS',
        defaultMessage: 'Device authenticity check passed',
    },
    TR_DEVICE_AUTHENTICITY_ERROR: {
        id: 'TR_DEVICE_AUTHENTICITY_ERROR',
        defaultMessage: "We can't authenticate your device",
    },
    TR_FEE_ROUNDING_DEFAULT_WARNING: {
        id: 'TR_FEE_ROUNDING_DEFAULT_WARNING',
        defaultMessage: 'The fee rate has been adjusted to {feeRate} to prevent unusable amounts.',
    },
    TR_FEE_ROUNDING_BASEFEE_WARNING: {
        id: 'TR_FEE_ROUNDING_BASEFEE_WARNING',
        defaultMessage:
            'The fee rate of {feeRate} has been increased to pay for the chained transactions within the mempool',
    },
    TR_FEE_RATE_CHANGED: {
        id: 'TR_FEE_RATE_CHANGED',
        defaultMessage: 'Fee rate has changed to complete transaction.',
    },
    TR_COINJOIN_ROUND_COUNTDOWN_PLURAL: {
        id: 'TR_COINJOIN_ROUND_COUNTDOWN_PLURAL',
        description:
            'value including unit i.e. 5 minutes 15 seconds, firstValue for handling plural',
        defaultMessage: 'Next transaction signing starts in {value}',
    },
    TR_COINJOIN_ROUND_COUNTDOWN_OVERTIME: {
        id: 'TR_COINJOIN_ROUND_COUNTDOWN_OVERTIME',
        defaultMessage: 'a moment',
        description: 'when TR_COINJOIN_ROUND_COUNTDOWN runs out of time',
    },
    TR_VIEW: {
        id: 'TR_VIEW',
        defaultMessage: 'View',
    },
    TR_MY_COINS: {
        id: 'TR_MY_COINS',
        defaultMessage: 'Privacy',
    },
    TR_ANONYMIZING: {
        id: 'TR_ANONYMIZING',
        defaultMessage: 'Running',
    },
    TR_NOT_PRIVATE: {
        id: 'TR_NOT_PRIVATE',
        defaultMessage: 'Not Private',
    },
    TR_PRIVATE: {
        id: 'TR_PRIVATE',
        defaultMessage: 'Private',
    },
    TR_SERVICE_FEE: {
        id: 'TR_SERVICE_FEE',
        description: 'Heading in coin join settings',
        defaultMessage: 'One-time service fee',
    },
    TR_COINJOIN_SETUP: {
        id: 'TR_COINJOIN_SETUP',
        description: 'Heading in coin join settings',
        defaultMessage: "Your coins will be mixed with other peoples' to achieve privacy.",
    },
    TR_COINJOIN_SETUP_HEADING: {
        id: 'TR_COINJOIN_SETUP_HEADING',
        description: 'Heading in coinjoin account details',
        defaultMessage: 'Coinjoin setup',
    },
    TR_RECOMMENDED: {
        id: 'TR_RECOMMENDED',
        description: 'Coinjoin setup option',
        defaultMessage: 'Recommended',
    },
    TR_CUSTOM: {
        id: 'TR_CUSTOM',
        description: 'Coinjoin setup option',
        defaultMessage: 'Custom',
    },
    TR_COINJOIN_TILE_1_TITLE: {
        id: 'TR_COINJOIN_TILE_1_TITLE',
        description: 'Tile in coinjoin settings',
        defaultMessage: 'May take a few hours',
    },
    TR_COINJOIN_TILE_2_TITLE: {
        id: 'TR_COINJOIN_TILE_2_TITLE',
        description: 'Tile in coinjoin settings',
        defaultMessage: 'Works when connected',
    },
    TR_COINJOIN_TILE_3_TITLE: {
        id: 'TR_COINJOIN_TILE_3_TITLE',
        description: 'Tile in coinjoin settings',
        defaultMessage: 'Protected by your Trezor',
    },
    TR_COINJOIN_TILE_1_DESCRIPTION: {
        id: 'TR_COINJOIN_TILE_1_DESCRIPTION',
        description: 'Tile in coinjoin settings',
        defaultMessage: 'You can lock your computer and Trezor',
    },
    TR_COINJOIN_TILE_2_DESCRIPTION: {
        id: 'TR_COINJOIN_TILE_2_DESCRIPTION',
        description: 'Tile in coinjoin settings',
        defaultMessage: 'You can safely pause coinjoin',
    },
    TR_COINJOIN_TILE_3_DESCRIPTION: {
        id: 'TR_COINJOIN_TILE_3_DESCRIPTION',
        description: 'Tile in coinjoin settings',
        defaultMessage: 'Your bitcoin is always under your control',
    },
    TR_SERVICE_FEE_NOTE: {
        id: 'TR_SERVICE_FEE_NOTE',
        description: 'Note in coinjoin strategy settings',
        defaultMessage: "Note: You're also paying a mining fee",
    },
    TR_MINING_FEE_NOTE: {
        id: 'TR_MINING_FEE_NOTE',
        description: 'Note in coinjoin strategy settings',
        defaultMessage: 'Mining fee might be lower. Selected fee is the max value.',
    },
    TR_SKIP_ROUNDS: {
        id: 'TR_SKIP_ROUNDS',
        description: 'Coinjoin strategy item - average ratio of skipped coin join rounds',
        defaultMessage: 'Round skipping',
    },
    TR_SKIP_ROUNDS_HEADING: {
        id: 'TR_SKIP_ROUNDS_HEADING',
        description: 'Heading in coin join settings',
        defaultMessage: 'Allow Trezor to skip rounds',
    },
    TR_SKIP_ROUNDS_DESCRIPTION: {
        id: 'TR_SKIP_ROUNDS_DESCRIPTION',
        description: 'Description in coin join settings',
        defaultMessage:
            'Skipping rounds makes it more difficult to trace your inputs, helping further obscure the origin of the funds.',
    },
    TR_MAX_MINING_FEE: {
        id: 'TR_MAX_MINING_FEE',
        description: 'Coinjoin strategy item - fee amount',
        defaultMessage: 'Max mining fee',
    },
    TR_NOTHING_TO_ANONYMIZE: {
        id: 'TR_NOTHING_TO_ANONYMIZE',
        description: 'Tooltip content for disabled button in coinjoin section',
        defaultMessage: 'Nothing to make private',
    },
    TR_COINJOIN_PHASE_0_MESSAGE: {
        id: 'TR_COINJOIN_PHASE_0_MESSAGE',
        defaultMessage: 'Collecting inputs',
    },
    TR_COINJOIN_PHASE_1_MESSAGE: {
        id: 'TR_COINJOIN_PHASE_1_MESSAGE',
        defaultMessage: 'Establishing connection',
    },
    TR_COINJOIN_PHASE_2_MESSAGE: {
        id: 'TR_COINJOIN_PHASE_2_MESSAGE',
        defaultMessage: 'Registering outputs',
    },
    TR_COINJOIN_PHASE_3_MESSAGE: {
        id: 'TR_COINJOIN_PHASE_3_MESSAGE',
        defaultMessage: 'Signing transactions',
    },
    TR_COINJOIN_PHASE_4_MESSAGE: {
        id: 'TR_COINJOIN_PHASE_4_MESSAGE',
        defaultMessage: 'Ending the round',
    },
    TR_LEFT: {
        id: 'TR_LEFT',
        description: 'As in "{time} Left"',
        defaultMessage: 'left',
    },
    TR_STOP: {
        id: 'TR_STOP',
        defaultMessage: 'Stop',
    },
    TR_AUTO_STOP_TOOLTIP: {
        id: 'TR_AUTO_STOP_TOOLTIP',
        defaultMessage: 'Coinjoin is in the signing phase. Click to stop it after this round.',
        description: 'Tooltip for TR_AUTO_STOP button',
    },
    TR_STOPPING: {
        id: 'TR_STOPPING',
        defaultMessage: 'Stopping',
        description:
            'Button in coinjoin summary. Session is not in critical phase and auto stop is enabled',
    },
    TR_RESUME: {
        id: 'TR_RESUME',
        defaultMessage: 'Resume',
        description:
            'Button hover in coinjoin summary. Session is not in critical phase and auto stop is enabled',
    },
    TR_CANCEL_COINJOIN: {
        id: 'TR_CANCEL_COINJOIN',
        defaultMessage: 'Cancel coinjoin',
    },
    TR_CANCEL_COINJOIN_QUESTION: {
        id: 'TR_CANCEL_COINJOIN_QUESTION',
        defaultMessage: 'Do you really want to cancel this coinjoin?',
    },
    TR_CANCEL_COINJOIN_NO: {
        id: 'TR_CANCEL_COINJOIN_NO',
        defaultMessage: 'No, continue',
    },
    TR_CANCEL_COINJOIN_YES: {
        id: 'TR_CANCEL_COINJOIN_YES',
        defaultMessage: 'Yes, cancel it',
    },
    TR_PAUSED: {
        id: 'TR_PAUSED',
        defaultMessage: 'Paused',
    },
    TR_ANONYMIZATION_PAUSED: {
        id: 'TR_ANONYMIZATION_PAUSED',
        defaultMessage: 'Coinjoin paused',
    },
    TR_RESUMING: {
        id: 'TR_RESUMING',
        defaultMessage: 'Resuming',
    },
    TR_COINJOIN_RUNNING: {
        id: 'TR_COINJOIN_RUNNING',
        defaultMessage: 'Coinjoin running',
    },
    TR_DO_NOT_DISCONNECT_DEVICE: {
        id: 'TR_DO_NOT_DISCONNECT_DEVICE',
        defaultMessage: "Don't disconnect your device",
    },
    TR_DISMISS: {
        id: 'TR_DISMISS',
        defaultMessage: 'Dismiss',
    },
    TR_VIEW_ACCOUNT: {
        id: 'TR_VIEW_ACCOUNT',
        defaultMessage: 'View account',
    },
    TR_COINJOIN_COMPLETED: {
        id: 'TR_COINJOIN_COMPLETED',
        defaultMessage: 'Coinjoin completed successfully',
    },
    TR_COINJOIN_COMPLETED_DESCRIPTION: {
        id: 'TR_COINJOIN_COMPLETED_DESCRIPTION',
        defaultMessage: 'All your funds were coinjoined successfully',
    },
    TR_COINJOIN_ENDED: {
        id: 'TR_COINJOIN_ENDED',
        description: 'Modal subheading when coinjoin ends',
        defaultMessage: 'Coinjoin ended',
    },
    TR_MORE_ROUNDS_NEEDED_DESCRIPTION: {
        id: 'TR_MORE_ROUNDS_NEEDED_DESCRIPTION',
        description: 'Modal description when coinjoin ends',
        defaultMessage:
            "We couldn't achieve your desired privacy level within the reserved rounds. You can start another coinjoin without paying service fees again.",
    },
    TR_COINJOIN_ANONYMITY_LEVEL_SETUP_TITLE: {
        id: 'TR_COINJOIN_ANONYMITY_LEVEL_SETUP_TITLE',
        defaultMessage: 'Desired privacy level',
    },
    TR_COINJOIN_ANONYMITY_LEVEL_SETUP_DESCRIPTION: {
        id: 'TR_COINJOIN_ANONYMITY_LEVEL_SETUP_DESCRIPTION',
        defaultMessage:
            'Shows the number of people with whom your resources are indistinguishable.',
    },
    TR_NOT_ENOUGH_ANONYMIZED_FUNDS_WARNING: {
        id: 'TR_NOT_ENOUGH_ANONYMIZED_FUNDS_WARNING',
        description: 'Warning in coinjoin send form',
        defaultMessage:
            "You don't have enough private funds. Either make more coins private, manually select UTXOs in coin control, or lower the privacy level.",
    },
    TR_NOT_ENOUGH_ANONYMIZED_FUNDS_RBF_WARNING: {
        id: 'TR_NOT_ENOUGH_ANONYMIZED_FUNDS_RBF_WARNING',
        description: 'Warning in coinjoin rbf form',
        defaultMessage:
            "You don't have enough private funds. Either make more coins private or lower the privacy level.",
    },
    TR_UTXO_REGISTERED_IN_COINJOIN_RBF_WARNING: {
        id: 'TR_UTXO_REGISTERED_IN_COINJOIN_RBF_WARNING',
        description: 'Warning in coinjoin rbf form',
        defaultMessage: 'Your coins are in use. Turn off the coinjoin first.',
    },
    TR_BREAKING_ANONYMITY_CHECKBOX: {
        id: 'TR_BREAKING_ANONYMITY_CHECKBOX',
        description: 'Checkbox in coinjoin send form',
        defaultMessage: "I understand that I'm compromising my anonymity.",
    },
    TR_NOT_ENOUGH_ANONYMIZED_FUNDS_TOOLTIP: {
        id: 'TR_NOT_ENOUGH_ANONYMIZED_FUNDS_TOOLTIP',
        description: 'Tooltip in coinjoin send form',
        defaultMessage: 'You can:',
    },
    TR_COINJOIN_LOGS_TITLE: {
        id: 'TR_COINJOIN_LOGS_TITLE',
        defaultMessage: 'Coinjoin debug log',
    },
    TR_COINJOIN_LOGS_DESCRIPTION: {
        id: 'TR_COINJOIN_LOGS_DESCRIPTION',
        defaultMessage: 'Open folder with log files.',
    },
    TR_COINJOIN_LOGS_ACTION: {
        id: 'TR_COINJOIN_LOGS_ACTION',
        defaultMessage: 'Find logs',
    },
    TR_ANONYMIZATION_OPTION_1: {
        id: 'TR_ANONYMIZATION_OPTION_1',
        description: 'Tooltip in coinjoin send form',
        defaultMessage: 'Make more coins private',
    },
    TR_ANONYMIZATION_OPTION_2: {
        id: 'TR_ANONYMIZATION_OPTION_2',
        description: 'Tooltip in coinjoin send form',
        defaultMessage: 'Select UTXOs in <button>Coin Control</button>',
    },
    TR_ANONYMIZATION_OPTION_3: {
        id: 'TR_ANONYMIZATION_OPTION_3',
        description: 'Tooltip in coinjoin send form',
        defaultMessage: 'Reduce privacy level',
    },
    TR_NOT_ENOUGH_ANONYMIZED_FUNDS: {
        id: 'TR_NOT_ENOUGH_ANONYMIZED_FUNDS',
        description: 'Secondary button text in coinjoin send form',
        defaultMessage: "You don't have enough private funds.",
    },
    TR_SEND_NOT_ANONYMIZED_COINS: {
        id: 'TR_SEND_NOT_ANONYMIZED_COINS',
        description: 'Send button text in coinjoin account when low-anonymity UTXOs are selected',
        defaultMessage: 'Send non-private coins',
    },
    TR_SIGN_WITH_NOT_ANONYMIZED_COINS: {
        id: 'TR_SIGN_WITH_NOT_ANONYMIZED_COINS',
        description: 'Sign button text in coinjoin account when low-anonymity UTXOs are selected',
        defaultMessage: 'Sign with non-private coins',
    },
    TR_YOU_SHOULD_ANONYMIZE: {
        id: 'TR_YOU_SHOULD_ANONYMIZE',
        description: 'Secondary button text in coinjoin send form',
        defaultMessage: 'You should make them private',
    },
    TR_LOOKING_FOR_COINJOIN_ROUND: {
        id: 'TR_LOOKING_FOR_COINJOIN_ROUND',
        defaultMessage: 'Waiting for a round',
    },
    TR_COINJOIN_SESSION_COUNTDOWN_PLURAL: {
        id: 'TR_COINJOIN_SESSION_COUNTDOWN_PLURAL',
        description: 'value including unit i.e. 5 hours 15 minutes, firstValue for handling plural',
        defaultMessage: '{value} {firstValue, plural, one {left} other {left}}',
    },
    TR_COINJOIN_ACCOUNT_RESCAN_TITLE: {
        id: 'TR_COINJOIN_ACCOUNT_RESCAN_TITLE',
        defaultMessage: 'Rescan account',
    },
    TR_COINJOIN_ACCOUNT_RESCAN_DESCRIPTION: {
        id: 'TR_COINJOIN_ACCOUNT_RESCAN_DESCRIPTION',
        defaultMessage:
            'In case of incorrect transaction history, you can fully rescan the account without optimizations. It may take longer than usual.',
    },
    TR_COINJOIN_ACCOUNT_RESCAN_ACTION: {
        id: 'TR_COINJOIN_ACCOUNT_RESCAN_ACTION',
        defaultMessage: 'Rescan account',
    },
    TR_COINJOIN_DISCOVERY_BLOCK_FETCHING: {
        id: 'TR_COINJOIN_DISCOVERY_BLOCK_FETCHING',
        defaultMessage: 'Fetching block filters',
    },
    TR_COINJOIN_DISCOVERY_MEMPOOL_FETCHING: {
        id: 'TR_COINJOIN_DISCOVERY_MEMPOOL_FETCHING',
        defaultMessage: 'Fetching mempool filters',
    },
    TR_COINJOIN_DISCOVERY_BLOCK_PROGRESS: {
        id: 'TR_COINJOIN_DISCOVERY_BLOCK_PROGRESS',
        defaultMessage: '{current} out of {total} blocks scanned',
    },
    TR_COINJOIN_DISCOVERY_MEMPOOL_PROGRESS: {
        id: 'TR_COINJOIN_DISCOVERY_MEMPOOL_PROGRESS',
        defaultMessage: '{current} out of {total} transactions analyzed',
    },
    TR_COINJOIN_DISCOVERY_TITLE: {
        id: 'TR_COINJOIN_DISCOVERY_TITLE',
        description: 'Heading of the Privacy account discovery loader',
        defaultMessage: 'Loading your Privacy account',
    },
    TR_COINJOIN_DISCOVERY_CAPTION_BLOCKS_LOCAL: {
        id: 'TR_COINJOIN_DISCOVERY_CAPTION_BLOCKS_LOCAL',
        description: 'Discovery loader caption, bold first line, max ~55 characters',
        defaultMessage: 'Blocks are checked locally on this computer.',
    },
    TR_COINJOIN_DISCOVERY_CAPTION_MEMPOOL_LOCAL: {
        id: 'TR_COINJOIN_DISCOVERY_CAPTION_MEMPOOL_LOCAL',
        description: 'Discovery loader caption, bold first line, max ~55 characters',
        defaultMessage: 'Unconfirmed transactions are checked on this computer.',
    },
    TR_COINJOIN_DISCOVERY_CAPTION_FILTERS_OVER_TOR: {
        id: 'TR_COINJOIN_DISCOVERY_CAPTION_FILTERS_OVER_TOR',
        description:
            'Discovery loader caption, line under both "…checked on this computer." captions, max ~75 characters',
        defaultMessage: 'Block filters are downloaded over Tor.',
    },
    TR_COINJOIN_DISCOVERY_CAPTION_DISCARD: {
        id: 'TR_COINJOIN_DISCOVERY_CAPTION_DISCARD',
        description:
            'Discovery loader caption, bold first line or a sentence in a paragraph, max ~55 characters',
        defaultMessage: "Filters that don't match are discarded.",
    },
    TR_COINJOIN_DISCOVERY_CAPTION_SERVER: {
        id: 'TR_COINJOIN_DISCOVERY_CAPTION_SERVER',
        description: 'Discovery loader caption, bold line, max ~55 characters',
        defaultMessage: 'No addresses are sent during the scan.',
    },
    TR_COINJOIN_DISCOVERY_CAPTION_FETCH: {
        id: 'TR_COINJOIN_DISCOVERY_CAPTION_FETCH',
        description:
            'Discovery loader caption, second line or a sentence in a paragraph, max ~55 characters',
        defaultMessage: 'Each match is fetched over one of four Tor circuits.',
    },
    TR_COINJOIN_DISCOVERY_CAPTION_KEEP: {
        id: 'TR_COINJOIN_DISCOVERY_CAPTION_KEEP',
        description:
            'Discovery loader caption, second line or a sentence in a paragraph, max ~55 characters',
        defaultMessage: 'Only your transactions are added to your account.',
    },
    TR_COINJOIN_DISCOVERY_LABEL_THIS_COMPUTER: {
        id: 'TR_COINJOIN_DISCOVERY_LABEL_THIS_COMPUTER',
        description: 'Label in the discovery illustration, max ~25 characters',
        defaultMessage: 'This computer',
    },
    TR_COINJOIN_DISCOVERY_LABEL_TOR_CIRCUIT_NUMBER: {
        id: 'TR_COINJOIN_DISCOVERY_LABEL_TOR_CIRCUIT_NUMBER',
        description:
            'Label beside the laptop in the discovery illustration, max ~16 characters, {number} is 1 to 5',
        defaultMessage: 'Tor circuit {number}',
    },
    TR_LOADING_ACCOUNTS: {
        id: 'TR_LOADING_ACCOUNTS',
        defaultMessage: 'Loading accounts...',
    },
    TR_LOADING_ACCOUNTS_DESCRIPTION: {
        id: 'TR_LOADING_ACCOUNTS_DESCRIPTION',
        defaultMessage: 'You can change your selected assets once your accounts are loaded.',
    },
    TR_MIGRATE: {
        defaultMessage: 'Migrate',
        id: 'TR_MIGRATE',
    },
    TR_TIMER_PAST_DEADLINE: {
        id: 'TR_TIMER_PAST_DEADLINE',
        defaultMessage: 'Almost there...',
    },
    TR_UNAVAILABLE_WHILE_LOADING: {
        id: 'TR_UNAVAILABLE_WHILE_LOADING',
        description: 'Coinjoin account navigation button tooltip during discovery',
        defaultMessage: 'Unavailable while accounts are loading',
    },
    TR_BIO_AUTH_LOCKED_HEADING: {
        id: 'TR_BIO_AUTH_LOCKED_HEADING',
        description: 'Heading of the modal saying that bio auth is not available',
        defaultMessage: 'Trezor Suite is locked',
    },
    TR_BIO_AUTH_LOCKED_TEXT_MAC: {
        id: 'TR_BIO_AUTH_LOCKED_TEXT_MAC',
        description: 'Heading of the modal saying that bio auth is not available',
        defaultMessage: 'Use Touch ID to unlock.',
    },
    TR_BIO_AUTH_LOCKED_TEXT_WIN: {
        id: 'TR_BIO_AUTH_LOCKED_TEXT_WIN',
        description: 'Text of the modal saying that bio auth is not available',
        defaultMessage: 'Use Windows Hello to unlock.',
    },
    TR_BIO_AUTH_UNLOCK: {
        id: 'TR_BIO_AUTH_UNLOCK',
        description: 'CTA to unlock suit with biometrics',
        defaultMessage: 'Unlock',
    },
    TR_BIO_AUTH_STATE_UNKNOWN_TOOLTIP: {
        id: 'TR_BIO_AUTH_STATE_UNKNOWN_TOOLTIP',
        description:
            'The tooltip content to tell users that the bio auth availability state is available',
        defaultMessage: 'Checking if biometric authentication is available.',
    },
    TR_BIO_AUTH_UNAVAILABLE_TOOLTIP: {
        id: 'TR_BIO_AUTH_UNAVAILABLE_TOOLTIP',
        description:
            "The tooltip content to tell the user why he can't turn on biometric authentication",
        defaultMessage: 'Biometric authentication is unavailable on your device.',
    },
    TR_VIEW_ALL: {
        id: 'TR_VIEW_ALL',
        description: 'Button opening changelog',
        defaultMessage: 'View all',
    },
    TR_DISABLED_ANONYMITY_CHANGE_MESSAGE: {
        id: 'TR_DISABLED_ANONYMITY_CHANGE_MESSAGE',
        defaultMessage: 'Editing disabled while coinjoin is running.',
    },
    TR_LOW_ANONYMITY_WARNING: {
        id: 'TR_LOW_ANONYMITY_WARNING',
        defaultMessage:
            "<red>Very low privacy.</red> We recommend using at least 1 in 5, as anything below this threshold isn't private.",
    },
    TR_SESSION_PHASE_ROUND_SEARCH: {
        id: 'TR_SESSION_PHASE_ROUND_SEARCH',
        defaultMessage: 'Looking for a round',
    },
    TR_SESSION_PHASE_COIN_SELECTION: {
        id: 'TR_SESSION_PHASE_COIN_SELECTION',
        defaultMessage: 'Choosing coins',
    },
    TR_SESSION_PHASE_ROUND_PAIRING: {
        id: 'TR_SESSION_PHASE_ROUND_PAIRING',
        defaultMessage: 'Selecting coins for the next round',
    },
    TR_SESSION_PHASE_COIN_REGISTRATION: {
        id: 'TR_SESSION_PHASE_COIN_REGISTRATION',
        defaultMessage: 'Registering coins',
    },
    TR_SESSION_ERROR_PHASE_MISSING_UTXOS: {
        id: 'TR_SESSION_ERROR_PHASE_MISSING_UTXOS',
        defaultMessage: 'Looking for available coins',
    },
    TR_SESSION_ERROR_PHASE_SKIPPING_ROUND: {
        id: 'TR_SESSION_ERROR_PHASE_SKIPPING_ROUND',
        defaultMessage: 'Skipping round',
    },
    TR_SESSION_ERROR_PHASE_RETRYING_PAIRING: {
        id: 'TR_SESSION_ERROR_PHASE_RETRYING_PAIRING',
        defaultMessage: 'Retrying pairing',
    },
    TR_SESSION_ERROR_PHASE_CRITICAL_ERROR: {
        id: 'TR_SESSION_ERROR_PHASE_CRITICAL_ERROR',
        defaultMessage: 'Critical error, stopping coinjoin.',
    },
    TR_SESSION_ERROR_PHASE_BLOCKED_UTXOS: {
        id: 'TR_SESSION_ERROR_PHASE_BLOCKED_UTXOS',
        defaultMessage: 'Coins not ready. Wait to try again.',
        description: 'Some of utxos are temporary banned, disable session for a while',
    },
    TR_SESSION_PHASE_AWAITING_CONFIRMATION: {
        id: 'TR_SESSION_PHASE_AWAITING_CONFIRMATION',
        defaultMessage: 'Confirming availability',
    },
    TR_SESSION_PHASE_WAITING_FOR_OTHERS: {
        id: 'TR_SESSION_PHASE_WAITING_FOR_OTHERS',
        defaultMessage: 'Waiting for participants',
    },
    TR_SESSION_PHASE_REGISTERING_OUTPUTS: {
        id: 'TR_SESSION_PHASE_REGISTERING_OUTPUTS',
        defaultMessage: 'Registering outputs',
    },
    TR_SESSION_PHASE_WAITING_FOR_COORDINATOR: {
        id: 'TR_SESSION_PHASE_WAITING_FOR_COORDINATOR',
        defaultMessage: 'Waiting for coordinator',
    },
    TR_SESSION_ERROR_PHASE_REGISTRATION_FAILED: {
        id: 'TR_SESSION_ERROR_PHASE_REGISTRATION_FAILED',
        defaultMessage: 'Verification failed—retrying',
    },
    TR_SESSION_PHASE_AWAITING_TRANSACTION: {
        id: 'TR_SESSION_PHASE_AWAITING_TRANSACTION',
        defaultMessage: 'Waiting for transaction',
    },
    TR_SESSION_PHASE_TRANSACTION_SIGNING: {
        id: 'TR_SESSION_PHASE_TRANSACTION_SIGNING',
        defaultMessage: 'Signing transaction',
    },
    TR_SESSION_PHASE_SENDING_SIGNATURE: {
        id: 'TR_SESSION_PHASE_SENDING_SIGNATURE',
        defaultMessage: 'Sending to coordinator',
    },
    TR_SESSION_PHASE_AWAITING_SIGNATURES: {
        id: 'TR_SESSION_PHASE_AWAITING_SIGNATURES',
        defaultMessage: 'Waiting for signatures',
    },
    TR_SESSION_PHASE_SIGNING_FAILED: {
        id: 'TR_SESSION_PHASE_SIGNING_FAILED',
        defaultMessage: 'Signing failed—retrying',
    },
    TR_COINJOIN_EXPLANATION_TITLE: {
        id: 'TR_COINJOIN_EXPLANATION_TITLE',
        defaultMessage: 'How it works',
    },
    TR_EMPTY_ACCOUNT_TITLE: {
        id: 'TR_EMPTY_ACCOUNT_TITLE',
        defaultMessage: 'No Funds',
    },
    TR_EMPTY_COINJOIN_ACCOUNT_SUBTITLE: {
        id: 'TR_EMPTY_COINJOIN_ACCOUNT_SUBTITLE',
        defaultMessage: 'Receive some funds and start coinjoining.',
    },
    TR_STEP: {
        id: 'TR_STEP',
        defaultMessage: 'Step {number}',
    },
    TR_STEP_OF_TOTAL: {
        id: 'TR_STEP_OF_TOTAL',
        defaultMessage: 'Step {index} of {total}',
    },
    TR_COINJOIN_STEP_1_TITLE: {
        id: 'TR_COINJOIN_STEP_1_TITLE',
        defaultMessage: 'Add bitcoin',
    },
    TR_COINJOIN_STEP_1_DESCRIPTION: {
        id: 'TR_COINJOIN_STEP_1_DESCRIPTION',
        defaultMessage: 'Send yourself bitcoin to make private',
    },
    TR_START_COINJOIN: {
        id: 'TR_START_COINJOIN',
        defaultMessage: 'Start coinjoin',
    },
    TR_COINJOIN_STEP_2_DESCRIPTION: {
        id: 'TR_COINJOIN_STEP_2_DESCRIPTION',
        defaultMessage: 'Click the button and confirm it on your Trezor.',
    },
    TR_COINJOIN_STEP_3_TITLE: {
        id: 'TR_COINJOIN_STEP_3_TITLE',
        defaultMessage: 'Wait for the magic',
    },
    TR_COINJOIN_STEP_3_DESCRIPTION: {
        id: 'TR_COINJOIN_STEP_3_DESCRIPTION',
        defaultMessage: "Your coins will be mixed with other peoples' to achieve privacy",
    },
    TR_ZERO_PHISHING_TOOLTIP: {
        id: 'TR_ZERO_PHISHING_TOOLTIP',
        defaultMessage:
            'Address poisoning alert. This transaction looks suspicious. <a>Learn more</a>',
    },
    TR_PHISHING_TOOLTIP_FAKE_TOKEN: {
        id: 'TR_PHISHING_TOOLTIP_FAKE_TOKEN',
        defaultMessage:
            'This transaction includes tokens not found in any verified list and may be fake. <a>Learn more</a>',
    },
    TR_PHISHING_TOOLTIP_UNKNOWN_TX: {
        id: 'TR_PHISHING_TOOLTIP_UNKNOWN_TX',
        defaultMessage:
            'This transaction type is unknown and could not be decoded. <a>Learn more</a>',
    },
    TR_PHISHING_TOOLTIP_DUST_AMOUNT: {
        id: 'TR_PHISHING_TOOLTIP_DUST_AMOUNT',
        defaultMessage:
            'This transaction has a negligible value, which may indicate a dust attack. <a>Learn more</a>',
    },
    TR_PHISHING_TOOLTIP_ZERO_AMOUNT: {
        id: 'TR_PHISHING_TOOLTIP_ZERO_AMOUNT',
        defaultMessage:
            'This zero-value token transfer may be an address poisoning attempt. <a>Learn more</a>',
    },
    TR_PHISHING_TOOLTIP_TRC10_TRANSFER: {
        id: 'TR_PHISHING_TOOLTIP_TRC10_TRANSFER',
        defaultMessage: 'This TRC10 token transfer may be a scam. <a>Learn more</a>',
    },
    TR_PHISHING_TOOLTIP_UNSOLICITED_ASSET_OFFER: {
        id: 'TR_PHISHING_TOOLTIP_UNSOLICITED_ASSET_OFFER',
        defaultMessage:
            'Someone offered this balance to your account. Nothing has been received, and claiming it costs a reserve. <a>Learn more</a>',
    },
    TR_ZERO_PHISHING_BANNER: {
        id: 'TR_ZERO_PHISHING_BANNER',
        defaultMessage:
            'Proceed with caution. This may be a fraudulent transaction. <a>Learn more</a>',
    },
    TR_PHISHING_BANNER_FAKE_TOKEN: {
        id: 'TR_PHISHING_BANNER_FAKE_TOKEN',
        defaultMessage:
            'Proceed with caution. This transaction may include hidden or unrecognized tokens. <a>Learn more</a>',
    },
    TR_PHISHING_BANNER_UNKNOWN_TX: {
        id: 'TR_PHISHING_BANNER_UNKNOWN_TX',
        defaultMessage:
            "Proceed with caution. This transaction couldn't be fully verified. <a>Learn more</a>",
    },
    TR_PHISHING_BANNER_DUST_AMOUNT: {
        id: 'TR_PHISHING_BANNER_DUST_AMOUNT',
        defaultMessage:
            'Proceed with caution. This transaction contains dust amounts, which can be used in scams. <a>Learn more</a>',
    },
    TR_PHISHING_BANNER_ZERO_AMOUNT: {
        id: 'TR_PHISHING_BANNER_ZERO_AMOUNT',
        defaultMessage:
            'Proceed with caution. This transaction has a zero amount and may be suspicious. <a>Learn more</a>',
    },
    TR_PHISHING_BANNER_TRC10_TRANSFER: {
        id: 'TR_PHISHING_BANNER_TRC10_TRANSFER',
        defaultMessage:
            'Proceed with caution. This transaction is a TRC10 transfer and may be suspicious. <a>Learn more</a>',
    },
    TR_PHISHING_BANNER_UNSOLICITED_ASSET_OFFER: {
        id: 'TR_PHISHING_BANNER_UNSOLICITED_ASSET_OFFER',
        defaultMessage:
            'Proceed with caution. Someone offered this balance to your account without being asked. Nothing is received unless you claim it, which locks up a reserve. <a>Learn more</a>',
    },
    TR_HIDE_TRANSACTION: {
        id: 'TR_HIDE_TRANSACTION',
        defaultMessage: 'Mark as suspicious',
    },
    TR_UNHIDE_TRANSACTION: {
        id: 'TR_UNHIDE_TRANSACTION',
        defaultMessage: 'Mark as safe',
    },
    TR_MARKED_AS_RECOGNIZED_BANNER: {
        id: 'TR_MARKED_AS_RECOGNIZED_BANNER',
        defaultMessage: "You've confirmed this transaction is safe.",
    },
    TR_HIDE_TRANSACTION_TOOLTIP: {
        id: 'TR_HIDE_TRANSACTION_TOOLTIP',
        defaultMessage:
            'Disable auto-eject in application settings to mark this transaction as suspicious.',
    },
    TR_UNHIDE_TRANSACTION_TOOLTIP: {
        id: 'TR_UNHIDE_TRANSACTION_TOOLTIP',
        defaultMessage:
            'Disable auto-eject in application settings to mark this transaction as safe.',
    },
    TR_SENDFORM_LABELING_EXAMPLE_1: {
        id: 'TR_SENDFORM_LABELING_EXAMPLE_1',
        defaultMessage: 'Savings',
    },
    TR_SENDFORM_LABELING_EXAMPLE_2: {
        id: 'TR_SENDFORM_LABELING_EXAMPLE_2',
        defaultMessage: 'Rent',
    },
    TR_ANONYMITY_SET_ERROR: {
        id: 'TR_ANONYMITY_SET_ERROR',
        defaultMessage: 'Error calculating your privacy, try again later',
    },
    TR_COINJOIN_INTERRUPTED_ERROR: {
        id: 'TR_COINJOIN_INTERRUPTED_ERROR',
        defaultMessage: 'Coinjoin has been interrupted because of an external error',
    },
    TR_ERROR: {
        id: 'TR_ERROR',
        defaultMessage: 'Error',
    },
    TR_UNECO_COINJOIN_AGREE: {
        id: 'TR_UNECO_COINJOIN_AGREE',
        defaultMessage: 'I understand',
    },
    TR_UNECO_COINJOIN_TITLE: {
        id: 'TR_UNECO_COINJOIN_TITLE',
        defaultMessage: 'Uneconomical coinjoin',
    },
    TR_UNECO_COINJOIN_EXPLANATION: {
        id: 'TR_UNECO_COINJOIN_EXPLANATION',
        defaultMessage:
            'If your account balance is below the recommended minimum ({crypto}) coinjoin may be uneconomical. Press <b>Cancel</b> to go back and add more funds, or <b>I understand</b> to proceed with the coinjoin.',
    },
    TR_AMOUNT_SENT: {
        id: 'TR_AMOUNT_SENT',
        defaultMessage: 'Amount to send',
    },
    TR_SIGNING_WITH: {
        id: 'TR_SIGNING_WITH',
        defaultMessage: 'Signing with',
    },
    TR_SUMMARY: {
        id: 'TR_SUMMARY',
        defaultMessage: 'Summary',
    },
    TR_TOTAL_AMOUNT: {
        id: 'TR_TOTAL_AMOUNT',
        defaultMessage: 'Total amount',
    },
    TR_TOTAL_INCLUDING_FEE: {
        id: 'TR_TOTAL_INCLUDING_FEE',
        defaultMessage: 'Total including fee',
    },
    TR_REWARD_TOKENS: {
        id: 'TR_REWARD_TOKENS',
        defaultMessage: 'Reward tokens',
    },
    TR_INCLUDING_FEE: {
        id: 'TR_INCLUDING_FEE',
        defaultMessage: 'Including fee',
    },
    TR_DESKTOP_APP_PROMO_HEADING: {
        id: 'TR_DESKTOP_APP_PROMO_HEADING',
        defaultMessage: 'Get the most out of Trezor Suite',
    },
    TR_DESKTOP_APP_PROMO_TEXT: {
        id: 'TR_DESKTOP_APP_PROMO_TEXT',
        defaultMessage: 'Take control of your crypto—right from your desktop.',
    },
    TR_DESKTOP_APP_PROMO_GET: {
        id: 'TR_DESKTOP_APP_PROMO_GET',
        defaultMessage: 'Get the Trezor Suite desktop app',
    },
    TR_REFER_A_FRIEND: {
        id: 'TR_REFER_A_FRIEND',
        defaultMessage: 'Refer-A-Friend',
    },
    TR_REFER_A_FRIEND_NO_WALLET_TOOLTIP: {
        id: 'TR_REFER_A_FRIEND_NO_WALLET_TOOLTIP',
        defaultMessage: 'Switch to your standard wallet to see your referral link and rewards.',
    },
    TR_PROMO_BANNER_DASHBOARD_BFH26_TS7_ACCESSORY_PACK_TITLE: {
        id: 'TR_PROMO_BANNER_DASHBOARD_BFH26_TS7_ACCESSORY_PACK_TITLE',
        defaultMessage: 'Complete your setup',
    },
    TR_PROMO_BANNER_DASHBOARD_BFH26_TS7_ACCESSORY_PACK_DESCRIPTION: {
        id: 'TR_PROMO_BANNER_DASHBOARD_BFH26_TS7_ACCESSORY_PACK_DESCRIPTION',
        defaultMessage: 'Trezor Safe 7 Accessory Pack. Save 33%.',
    },
    TR_PROMO_BANNER_DASHBOARD_BFH26_KEEP_METAL_TITLE: {
        id: 'TR_PROMO_BANNER_DASHBOARD_BFH26_KEEP_METAL_TITLE',
        defaultMessage: 'Back up your wallet',
    },
    TR_PROMO_BANNER_DASHBOARD_BFH26_KEEP_METAL_DESCRIPTION: {
        id: 'TR_PROMO_BANNER_DASHBOARD_BFH26_KEEP_METAL_DESCRIPTION',
        defaultMessage: 'Trezor Keep Metal, in stainless steel. Save 30%.',
    },
    TR_PROMO_BANNER_DASHBOARD_BFH26_TS3_GIFT_TITLE: {
        id: 'TR_PROMO_BANNER_DASHBOARD_BFH26_TS3_GIFT_TITLE',
        defaultMessage: 'A gift for someone close',
    },
    TR_PROMO_BANNER_DASHBOARD_BFH26_TS3_GIFT_DESCRIPTION: {
        id: 'TR_PROMO_BANNER_DASHBOARD_BFH26_TS3_GIFT_DESCRIPTION',
        defaultMessage: 'Trezor Safe 3. Save 34%.',
    },
    TR_PROMO_BANNER_DASHBOARD_BFH26_TS3_BACKUP_TITLE: {
        id: 'TR_PROMO_BANNER_DASHBOARD_BFH26_TS3_BACKUP_TITLE',
        defaultMessage: 'Get a backup device',
    },
    TR_PROMO_BANNER_DASHBOARD_BFH26_TS3_BACKUP_DESCRIPTION: {
        id: 'TR_PROMO_BANNER_DASHBOARD_BFH26_TS3_BACKUP_DESCRIPTION',
        defaultMessage: 'Trezor Safe 3. Save 34% until 5 Jan.',
    },
    TR_PROMO_BANNER_DASHBOARD_BFH26_TS7_COMPLETE_KIT_TITLE: {
        id: 'TR_PROMO_BANNER_DASHBOARD_BFH26_TS7_COMPLETE_KIT_TITLE',
        defaultMessage: 'Gift the full setup',
    },
    TR_PROMO_BANNER_DASHBOARD_BFH26_TS7_COMPLETE_KIT_DESCRIPTION: {
        id: 'TR_PROMO_BANNER_DASHBOARD_BFH26_TS7_COMPLETE_KIT_DESCRIPTION',
        defaultMessage: 'Trezor Safe 7 Complete Kit. Save 35%.',
    },
    TR_PROMO_BANNER_DASHBOARD_BFH26_EGIFT_CARD_TITLE: {
        id: 'TR_PROMO_BANNER_DASHBOARD_BFH26_EGIFT_CARD_TITLE',
        defaultMessage: 'Give a Trezor eGift Card',
    },
    TR_PROMO_BANNER_DASHBOARD_BFH26_EGIFT_CARD_DESCRIPTION: {
        id: 'TR_PROMO_BANNER_DASHBOARD_BFH26_EGIFT_CARD_DESCRIPTION',
        defaultMessage: 'Delivered by email. Let them choose.',
    },
    TR_PROMO_BANNER_DASHBOARD_BFH26_TS7_UPGRADE_TITLE: {
        id: 'TR_PROMO_BANNER_DASHBOARD_BFH26_TS7_UPGRADE_TITLE',
        defaultMessage: 'Your next Trezor',
    },
    TR_PROMO_BANNER_DASHBOARD_BFH26_TS7_UPGRADE_DESCRIPTION: {
        id: 'TR_PROMO_BANNER_DASHBOARD_BFH26_TS7_UPGRADE_DESCRIPTION',
        defaultMessage: 'Upgrade to Trezor Safe 7. Save 28%.',
    },
    TR_REFERRAL_DISCOVER_STANDARD_WALLET: {
        id: 'TR_REFERRAL_DISCOVER_STANDARD_WALLET',
        defaultMessage: 'Open your standard wallet to use Refer-A-Friend.',
    },
    TR_REFERRAL_UNAVAILABLE: {
        id: 'TR_REFERRAL_UNAVAILABLE',
        defaultMessage: 'Refer-A-Friend is currently unavailable.',
    },
    TR_REFERRAL_LOAD_REWARDS: {
        id: 'TR_REFERRAL_LOAD_REWARDS',
        defaultMessage: 'Load rewards',
    },
    TR_REFERRAL_LOAD_REWARDS_DESCRIPTION: {
        id: 'TR_REFERRAL_LOAD_REWARDS_DESCRIPTION',
        defaultMessage: 'Confirm on your Trezor to load your rewards.',
    },
    TR_REFERRAL_ERROR_PROGRAM: {
        id: 'TR_REFERRAL_ERROR_PROGRAM',
        defaultMessage: 'Refer-A-Friend couldn’t be loaded.',
    },
    TR_REFERRAL_ERROR_REWARDS: {
        id: 'TR_REFERRAL_ERROR_REWARDS',
        defaultMessage: 'Your rewards couldn’t be loaded.',
    },
    TR_REFERRAL_ERROR_GENERIC: {
        id: 'TR_REFERRAL_ERROR_GENERIC',
        defaultMessage: 'Something went wrong. Try again later.',
    },
    TR_QUICK_ACTION_DEBUG_EXPERIMENTAL_SETTINGS: {
        id: 'TR_QUICK_ACTION_DEBUG_EXPERIMENTAL_SETTINGS',
        defaultMessage: 'Debug and experimental settings',
    },
    TR_QUICK_ACTION_UPDATE_STATUS: {
        id: 'TR_QUICK_ACTION_UPDATE_STATUS',
        defaultMessage: 'Update status',
    },
    TR_REFERRAL_INVITATION_TITLE: {
        id: 'TR_REFERRAL_INVITATION_TITLE',
        defaultMessage: 'Invite friends, earn rewards',
    },
    TR_REFERRAL_CONNECT_DESCRIPTION: {
        id: 'TR_REFERRAL_CONNECT_DESCRIPTION',
        defaultMessage: 'Connect your Trezor to see your rewards.',
    },
    TR_REFERRAL_INVITATION_DESCRIPTION: {
        id: 'TR_REFERRAL_INVITATION_DESCRIPTION',
        defaultMessage: 'Get {rewardAmount} for each friend you invite.',
    },
    TR_REFERRAL_JOIN_PROGRAM: {
        id: 'TR_REFERRAL_JOIN_PROGRAM',
        defaultMessage: 'Join program',
    },
    TR_REFERRAL_OTHER_WALLET_TITLE: {
        id: 'TR_REFERRAL_OTHER_WALLET_TITLE',
        defaultMessage: 'This Trezor isn’t part of Refer-A-Friend yet.',
    },
    TR_REFERRAL_OTHER_WALLET_DESCRIPTION: {
        id: 'TR_REFERRAL_OTHER_WALLET_DESCRIPTION',
        defaultMessage:
            'This Trezor is setup with a different wallet. Joining here creates a separate link with its own rewards.',
    },
    TR_REFERRAL_CARD_YOU_GET: {
        id: 'TR_REFERRAL_CARD_YOU_GET',
        defaultMessage: 'You get',
    },
    TR_REFERRAL_CARD_VOUCHER: {
        id: 'TR_REFERRAL_CARD_VOUCHER',
        defaultMessage: '{rewardAmount} voucher',
    },
    TR_REFERRAL_CARD_THEY_GET: {
        id: 'TR_REFERRAL_CARD_THEY_GET',
        defaultMessage: 'They get',
    },
    TR_REFERRAL_CARD_FRIEND_DISCOUNT: {
        id: 'TR_REFERRAL_CARD_FRIEND_DISCOUNT',
        defaultMessage: '{friendDiscountPercentage}% off',
    },
    TR_REFERRAL_CARD_FRIEND_DISCOUNT_TOOLTIP: {
        id: 'TR_REFERRAL_CARD_FRIEND_DISCOUNT_TOOLTIP',
        defaultMessage:
            'Your friends get {friendDiscountPercentage}% off their orders of {minimumOrderAmount} or more.',
    },
    TR_REFERRAL_TERMS: {
        id: 'TR_REFERRAL_TERMS',
        defaultMessage:
            'By joining you agree to the <privacyPolicy>Privacy Policy</privacyPolicy>, the <programTerms>Refer a Friend Program Terms & Conditions</programTerms>, and the <generalTerms>General Terms of Use</generalTerms>.',
    },
    TR_REFERRAL_HOW_IT_WORKS: {
        id: 'TR_REFERRAL_HOW_IT_WORKS',
        defaultMessage: 'How it works',
    },
    TR_REFERRAL_GET_LINK: {
        id: 'TR_REFERRAL_GET_LINK',
        defaultMessage: 'Get your link',
    },
    TR_REFERRAL_GET_LINK_DESCRIPTION: {
        id: 'TR_REFERRAL_GET_LINK_DESCRIPTION',
        defaultMessage: 'Join the program and receive your unique referral link.',
    },
    TR_REFERRAL_INVITE_FRIENDS: {
        id: 'TR_REFERRAL_INVITE_FRIENDS',
        defaultMessage: 'Invite your friends',
    },
    TR_REFERRAL_INVITE_FRIENDS_DESCRIPTION: {
        id: 'TR_REFERRAL_INVITE_FRIENDS_DESCRIPTION',
        defaultMessage: 'Share your link in a message, an email, or a post.',
    },
    TR_REFERRAL_SPEND_REWARDS: {
        id: 'TR_REFERRAL_SPEND_REWARDS',
        defaultMessage: 'Spend on the Trezor Shop',
    },
    TR_REFERRAL_SPEND_REWARDS_DESCRIPTION: {
        id: 'TR_REFERRAL_SPEND_REWARDS_DESCRIPTION',
        defaultMessage: 'Earn {rewardAmount} vouchers to spend on Trezor products.',
    },
    TR_REFERRAL_FAQ_TITLE: {
        id: 'TR_REFERRAL_FAQ_TITLE',
        defaultMessage: 'Frequently asked questions',
    },
    TR_REFERRAL_FAQ_PROGRAM: {
        id: 'TR_REFERRAL_FAQ_PROGRAM',
        defaultMessage: 'What is the Refer-A-Friend program?',
    },
    TR_REFERRAL_FAQ_PROGRAM_ANSWER: {
        id: 'TR_REFERRAL_FAQ_PROGRAM_ANSWER',
        defaultMessage:
            'Invite friends to the Trezor Shop. When a friend places an order of {minimumOrderAmount} or more using your referral link, they get {friendDiscountPercentage}% off and you receive a {rewardAmount} reward in Suite.',
    },
    TR_REFERRAL_FAQ_JOIN: {
        id: 'TR_REFERRAL_FAQ_JOIN',
        defaultMessage: 'How do I join?',
    },
    TR_REFERRAL_FAQ_JOIN_ANSWER: {
        id: 'TR_REFERRAL_FAQ_JOIN_ANSWER',
        defaultMessage:
            'When the program is available, connect and unlock your Trezor in the standard wallet, then select Join program. No email or other personal details are required.',
    },
    TR_REFERRAL_FAQ_LEAVE: {
        id: 'TR_REFERRAL_FAQ_LEAVE',
        defaultMessage: 'How do I leave the program?',
    },
    TR_REFERRAL_FAQ_LEAVE_ANSWER: {
        id: 'TR_REFERRAL_FAQ_LEAVE_ANSWER',
        defaultMessage:
            'If you would like to leave the Refer-A-Friend program <leaveProgram>click here.</leaveProgram>',
    },
    TR_REFERRAL_LEAVE_TITLE: {
        id: 'TR_REFERRAL_LEAVE_TITLE',
        defaultMessage: 'Leave Refer-A-Friend',
    },
    TR_REFERRAL_LEAVE_DESCRIPTION: {
        id: 'TR_REFERRAL_LEAVE_DESCRIPTION',
        defaultMessage:
            "Your referral link will stop working and you'll lose any pending rewards. Your existing vouchers will still work at checkout until they expire, but they won't appear in Trezor Suite.",
    },
    TR_REFERRAL_LEAVE_VOUCHER_WARNING: {
        id: 'TR_REFERRAL_LEAVE_VOUCHER_WARNING',
        defaultMessage: 'Make a copy of your voucher codes before you leave.',
    },
    TR_REFERRAL_LEAVE_PROGRAM: {
        id: 'TR_REFERRAL_LEAVE_PROGRAM',
        defaultMessage: 'Leave program',
    },
    TR_REFERRAL_SHARE_DESCRIPTION: {
        id: 'TR_REFERRAL_SHARE_DESCRIPTION',
        defaultMessage:
            'Share this link. Your friends get {friendDiscountPercentage}% off orders of {minimumOrderAmount} or more, and you get a {rewardAmount} voucher.',
    },
    TR_REFERRAL_LINK: {
        id: 'TR_REFERRAL_LINK',
        defaultMessage: 'Referral link',
    },
    TR_REFERRAL_COPY_LINK: {
        id: 'TR_REFERRAL_COPY_LINK',
        defaultMessage: 'Copy link',
    },
    TR_REFERRAL_COPY_FAILED: {
        id: 'TR_REFERRAL_COPY_FAILED',
        defaultMessage: "Couldn't copy. Please try again.",
    },
    TR_REFERRAL_LIMIT_REACHED: {
        id: 'TR_REFERRAL_LIMIT_REACHED',
        defaultMessage:
            'You’ve reached the limit of {annualReferralLimit} referrals or {annualRewardLimit} in rewards for the last 12 months. Your link will work again on {nextResetDate}. Until then, friends won’t get {friendDiscountPercentage}% off and you won’t earn rewards.',
    },
    TR_REFERRAL_YOUR_REWARDS: {
        id: 'TR_REFERRAL_YOUR_REWARDS',
        defaultMessage: 'Your rewards',
    },
    TR_REFERRAL_CONDITIONS: {
        id: 'TR_REFERRAL_CONDITIONS',
        defaultMessage: 'Conditions',
    },
    TR_REFERRAL_VOUCHER_WAITING_PERIODS: {
        id: 'TR_REFERRAL_VOUCHER_WAITING_PERIODS',
        defaultMessage:
            "Vouchers are available within {cardWaitingPeriodDays} days of your friend's confirmed order if they paid by card, or {otherWaitingPeriodDays} days for other payment methods.",
    },
    TR_REFERRAL_TOTAL_EARNED: {
        id: 'TR_REFERRAL_TOTAL_EARNED',
        defaultMessage: 'Total earned',
    },
    TR_REFERRAL_VOUCHERS: {
        id: 'TR_REFERRAL_VOUCHERS',
        defaultMessage: 'Vouchers',
    },
    TR_REFERRAL_REFERRALS: {
        id: 'TR_REFERRAL_REFERRALS',
        defaultMessage: 'Referrals',
    },
    TR_REFERRAL_NO_REWARDS: {
        id: 'TR_REFERRAL_NO_REWARDS',
        defaultMessage: 'No rewards',
    },
    TR_REFERRAL_REWARDS_WILL_APPEAR: {
        id: 'TR_REFERRAL_REWARDS_WILL_APPEAR',
        defaultMessage: 'Your rewards will appear here',
    },
    TR_REFERRAL_VOUCHER_NUMBER: {
        id: 'TR_REFERRAL_VOUCHER_NUMBER',
        defaultMessage: 'Voucher #{number}',
    },
    TR_REFERRAL_VOUCHER_READY: {
        id: 'TR_REFERRAL_VOUCHER_READY',
        defaultMessage: 'Ready',
    },
    TR_REFERRAL_VOUCHER_PENDING: {
        id: 'TR_REFERRAL_VOUCHER_PENDING',
        defaultMessage: 'Pending',
    },
    TR_REFERRAL_VOUCHER_USED: {
        id: 'TR_REFERRAL_VOUCHER_USED',
        defaultMessage: 'Used',
    },
    TR_REFERRAL_VOUCHER_CANCELED: {
        id: 'TR_REFERRAL_VOUCHER_CANCELED',
        defaultMessage: 'Canceled',
    },
    TR_REFERRAL_VOUCHER_EXPIRED: {
        id: 'TR_REFERRAL_VOUCHER_EXPIRED',
        defaultMessage: 'Expired',
    },
    TR_REFERRAL_VOUCHER_AVAILABLE_IN: {
        id: 'TR_REFERRAL_VOUCHER_AVAILABLE_IN',
        defaultMessage: 'Available in {days} days',
    },
    TR_REFERRAL_VOUCHER_EXPIRATION: {
        id: 'TR_REFERRAL_VOUCHER_EXPIRATION',
        defaultMessage: 'Expiration date {date}',
    },
    TR_REFERRAL_VOUCHER_EXPIRED_ON: {
        id: 'TR_REFERRAL_VOUCHER_EXPIRED_ON',
        defaultMessage: 'Expired on {date}',
    },
    TR_REFERRAL_FAQ_SHARE: {
        id: 'TR_REFERRAL_FAQ_SHARE',
        defaultMessage: 'How do I refer a friend?',
    },
    TR_REFERRAL_FAQ_SHARE_ANSWER: {
        id: 'TR_REFERRAL_FAQ_SHARE_ANSWER',
        defaultMessage:
            'After joining, share your referral link with friends. You earn a reward when they use your link to place a qualifying order.',
    },
    TR_REFERRAL_FAQ_LIMIT: {
        id: 'TR_REFERRAL_FAQ_LIMIT',
        defaultMessage: 'Is there a limit to how many friends I can refer?',
    },
    TR_REFERRAL_FAQ_LIMIT_ANSWER: {
        id: 'TR_REFERRAL_FAQ_LIMIT_ANSWER',
        defaultMessage:
            'You can make up to {annualReferralLimit} referrals and earn up to {annualRewardLimit} in Trezor Shop vouchers within a 12-month period. Every order placed using your link counts, even if it’s later canceled or returned. Once you reach either limit, your friends won’t get {friendDiscountPercentage}% off and you won’t earn rewards until the date shown on this page.',
    },
    TR_REFERRAL_FAQ_PENDING: {
        id: 'TR_REFERRAL_FAQ_PENDING',
        defaultMessage: 'Why is my reward pending?',
    },
    TR_REFERRAL_FAQ_PENDING_ANSWER: {
        id: 'TR_REFERRAL_FAQ_PENDING_ANSWER',
        defaultMessage:
            'Your reward stays pending for {cardWaitingPeriodDays} days after your friend pays by card, or {otherWaitingPeriodDays} days if they use another payment method. This waiting period allows time for returns and cancellations. Once it ends, your voucher becomes available in Trezor Suite.',
    },
    TR_REFERRAL_FAQ_REDEEM: {
        id: 'TR_REFERRAL_FAQ_REDEEM',
        defaultMessage: 'How can I use my {rewardAmount} reward?',
    },
    TR_REFERRAL_FAQ_REDEEM_ANSWER: {
        id: 'TR_REFERRAL_FAQ_REDEEM_ANSWER',
        defaultMessage:
            'Your rewards appear here in Suite. When a reward is ready, use its voucher code at checkout on the Trezor Shop.',
    },
    TR_REFERRAL_FAQ_COMBINE: {
        id: 'TR_REFERRAL_FAQ_COMBINE',
        defaultMessage:
            'Can my friend combine the {friendDiscountPercentage}% with other promotions?',
    },
    TR_REFERRAL_FAQ_COMBINE_ANSWER: {
        id: 'TR_REFERRAL_FAQ_COMBINE_ANSWER',
        defaultMessage:
            'The referral discount cannot be combined with other promotions or discount codes.',
    },
    TR_REFERRAL_FAQ_SUPPORT: {
        id: 'TR_REFERRAL_FAQ_SUPPORT',
        defaultMessage: "My reward isn't working. What should I do?",
    },
    TR_REFERRAL_FAQ_SUPPORT_ANSWER: {
        id: 'TR_REFERRAL_FAQ_SUPPORT_ANSWER',
        defaultMessage:
            'Check the voucher code and its status in Suite. If the issue persists, contact Trezor Support.',
    },
    TR_REFERRAL_FAQ_OLD_PROGRAM: {
        id: 'TR_REFERRAL_FAQ_OLD_PROGRAM',
        defaultMessage: 'I was in the old Refer a Friend program. What do I do?',
    },
    TR_REFERRAL_FAQ_OLD_PROGRAM_ANSWER: {
        id: 'TR_REFERRAL_FAQ_OLD_PROGRAM_ANSWER',
        defaultMessage:
            'Join again here when the new program is available to receive a new referral link.',
    },
    TR_PROMO_BANNER_DASHBOARD_TS7_TITLE: {
        id: 'TR_PROMO_BANNER_DASHBOARD_TS7_TITLE',
        defaultMessage: 'Introducing Trezor Safe 7',
    },
    TR_PROMO_BANNER_DASHBOARD_TS7_DESCRIPTION: {
        id: 'TR_PROMO_BANNER_DASHBOARD_TS7_DESCRIPTION',
        defaultMessage: 'Radically transparent, fully wireless, and quantum‑ready.',
    },
    TR_PROMO_BANNER_DASHBOARD_TS7_BUTTON: {
        id: 'TR_PROMO_BANNER_DASHBOARD_TS7_BUTTON',
        defaultMessage: 'Learn more',
    },
    TR_PROMO_BANNER_DASHBOARD_ETH_VAULT_TITLE: {
        id: 'TR_PROMO_BANNER_DASHBOARD_ETH_VAULT_TITLE',
        defaultMessage: 'A new way to earn with ETH',
    },
    TR_PROMO_BANNER_DASHBOARD_ETH_VAULT_DESCRIPTION: {
        id: 'TR_PROMO_BANNER_DASHBOARD_ETH_VAULT_DESCRIPTION',
        defaultMessage: 'The new ETH vault is now available in DeFi Yield.',
    },
    TR_PROMO_BANNER_DASHBOARD_ETH_VAULT_BUTTON: {
        id: 'TR_PROMO_BANNER_DASHBOARD_ETH_VAULT_BUTTON',
        defaultMessage: 'Explore vault',
    },
    TR_PROMO_BANNER_DASHBOARD_DEFI_YIELD_TITLE: {
        id: 'TR_PROMO_BANNER_DASHBOARD_DEFI_YIELD_TITLE',
        defaultMessage: 'Put your assets to work securely',
    },
    TR_PROMO_BANNER_DASHBOARD_DEFI_YIELD_DESCRIPTION: {
        id: 'TR_PROMO_BANNER_DASHBOARD_DEFI_YIELD_DESCRIPTION',
        defaultMessage: 'Earn DeFi yield on ETH, USDC and USDT with Trezor-grade security.',
    },
    TR_PROMO_BANNER_DASHBOARD_DEFI_YIELD_BUTTON: {
        id: 'TR_PROMO_BANNER_DASHBOARD_DEFI_YIELD_BUTTON',
        defaultMessage: 'Get started',
    },
    TR_PROMO_BANNER_DASHBOARD_TRADING_EXPERIENCE_TITLE: {
        id: 'TR_PROMO_BANNER_DASHBOARD_TRADING_EXPERIENCE_TITLE',
        defaultMessage: 'Trading in Suite just got an upgrade',
    },
    TR_PROMO_BANNER_DASHBOARD_TRADING_EXPERIENCE_DESCRIPTION: {
        id: 'TR_PROMO_BANNER_DASHBOARD_TRADING_EXPERIENCE_DESCRIPTION',
        defaultMessage: 'Discover new DEX swaps, better rates, and a fresh design.',
    },
    TR_PROMO_BANNER_DASHBOARD_TRADING_EXPERIENCE_BUTTON: {
        id: 'TR_PROMO_BANNER_DASHBOARD_TRADING_EXPERIENCE_BUTTON',
        defaultMessage: "See what's new",
    },
    TR_ONBOARDING_FEEDBACK_BANNER_TITLE: {
        id: 'TR_ONBOARDING_FEEDBACK_BANNER_TITLE',
        defaultMessage: 'Before you get started',
    },
    TR_ONBOARDING_FEEDBACK_BANNER_DESCRIPTION: {
        id: 'TR_ONBOARDING_FEEDBACK_BANNER_DESCRIPTION',
        defaultMessage:
            'Tell us how you plan to use your Trezor. The survey closes when you select Get started.',
    },
    TR_ONBOARDING_FEEDBACK_BANNER_BUTTON: {
        id: 'TR_ONBOARDING_FEEDBACK_BANNER_BUTTON',
        defaultMessage: 'Take the survey',
    },
    TR_NO_DEVICE_ESHOP_BANNER_HEADING: {
        id: 'TR_NO_DEVICE_ESHOP_BANNER_HEADING',
        defaultMessage: 'Don’t have a Trezor yet?',
    },
    TR_NO_DEVICE_ESHOP_BANNER_DESCRIPTION: {
        id: 'TR_NO_DEVICE_ESHOP_BANNER_DESCRIPTION',
        defaultMessage: 'It’s the safest way to secure your crypto.',
    },
    TR_NO_DEVICE_ESHOP_BANNER_SETTINGS_DESCRIPTION: {
        id: 'TR_NO_DEVICE_ESHOP_BANNER_SETTINGS_DESCRIPTION',
        defaultMessage:
            'Secure your crypto offline and unlock its full potential with Trezor hardware wallets.',
    },
    TR_NO_DEVICE_ESHOP_BANNER_CTA: {
        id: 'TR_NO_DEVICE_ESHOP_BANNER_CTA',
        defaultMessage: 'Get Trezor',
    },
    TR_NO_DEVICE_ESHOP_BANNER_BULLET_SECURITY: {
        id: 'TR_NO_DEVICE_ESHOP_BANNER_BULLET_SECURITY',
        defaultMessage: '100% open-source code & design',
    },
    TR_NO_DEVICE_ESHOP_BANNER_BULLET_APP: {
        id: 'TR_NO_DEVICE_ESHOP_BANNER_BULLET_APP',
        defaultMessage: 'Secure crypto app for mobile & desktop',
    },
    TR_NO_DEVICE_ESHOP_BANNER_BULLET_SETUP: {
        id: 'TR_NO_DEVICE_ESHOP_BANNER_BULLET_SETUP',
        defaultMessage: 'Easy to set up & simple to recover',
    },
    TR_ENABLE_AUTOSTOP_COINJOIN: {
        id: 'TR_ENABLE_AUTOSTOP_COINJOIN',
        defaultMessage: 'Stop coinjoin after this round',
    },
    TR_TREZOR_WALLET: {
        id: 'TR_TREZOR_WALLET',
        defaultMessage: 'Trezor wallet',
    },
    TR_TREZOR_DEVICE_TUTORIAL_HEADING: {
        id: 'TR_TREZOR_DEVICE_TUTORIAL_HEADING',
        defaultMessage: 'Know your Trezor',
    },
    TR_TREZOR_DEVICE_TUTORIAL_DESCRIPTION: {
        id: 'TR_TREZOR_DEVICE_TUTORIAL_DESCRIPTION',
        defaultMessage: 'Learn how to use your Trezor with a short tutorial.',
    },
    TR_DEVICE_SETTINGS_TUTORIAL: {
        id: 'TR_DEVICE_SETTINGS_TUTORIAL',
        defaultMessage: 'Tutorial',
    },
    TR_CONTINUE_ON_TREZOR: {
        id: 'TR_CONTINUE_ON_TREZOR',
        defaultMessage: 'Continue on Trezor',
    },
    TR_HIDE_BALANCES: {
        id: 'TR_HIDE_BALANCES',
        defaultMessage: 'Hide balances',
    },
    TR_SHOW_BALANCES: {
        id: 'TR_SHOW_BALANCES',
        defaultMessage: 'Show balances',
    },
    TR_SEND_ADDRESS_SECTION: {
        id: 'TR_SEND_ADDRESS_SECTION',
        defaultMessage: 'To',
    },
    TR_SEND_RECIPIENT_ADDRESS: {
        id: 'TR_SEND_RECIPIENT_ADDRESS',
        defaultMessage:
            '{index, selectordinal, one {#st} two {#nd} few {#rd} other {#th} } Recipient',
    },
    TR_SEND_ADDRESS_CONFIRMATION_HEADING: {
        id: 'TR_SEND_ADDRESS_CONFIRMATION_HEADING',
        defaultMessage: 'Verify the address',
    },
    TR_SEND_ADDRESS_CONFIRMATION_ITEM_1_HEADING: {
        id: 'TR_SEND_ADDRESS_CONFIRMATION_ITEM_1_HEADING',
        defaultMessage: 'Go to the app or website where you originally got the address.',
    },
    TR_SEND_ADDRESS_CONFIRMATION_ITEM_2_HEADING: {
        id: 'TR_SEND_ADDRESS_CONFIRMATION_ITEM_2_HEADING',
        defaultMessage: "Compare the original address with what's on your Trezor.",
    },
    TR_SEND_ADDRESS_CONFIRMATION_ITEM_3_HEADING: {
        id: 'TR_SEND_ADDRESS_CONFIRMATION_ITEM_3_HEADING',
        defaultMessage: 'If they match exactly, confirm on your Trezor.',
    },
    TR_SEND_ADDRESS_CONFIRMATION_NOTE: {
        id: 'TR_SEND_ADDRESS_CONFIRMATION_NOTE',
        defaultMessage:
            'Verify that the original address matches the address on your Trezor exactly.',
    },
    TR_RECEIVE_ADDRESS_CONFIRMATION_HEADING: {
        id: 'TR_RECEIVE_ADDRESS_CONFIRMATION_HEADING',
        defaultMessage: 'Before confirming on Trezor',
    },
    TR_RECEIVE_ADDRESS_CONFIRMATION_ITEM_1_HEADING: {
        id: 'TR_RECEIVE_ADDRESS_CONFIRMATION_ITEM_1_HEADING',
        defaultMessage: 'Copy or scan address',
    },
    TR_RECEIVE_ADDRESS_CONFIRMATION_ITEM_1_DESCRIPTION: {
        id: 'TR_RECEIVE_ADDRESS_CONFIRMATION_ITEM_1_DESCRIPTION',
        defaultMessage: 'Copy from Trezor Suite or scan the QR code on your Trezor.',
    },
    TR_RECEIVE_ADDRESS_CONFIRMATION_ITEM_2_HEADING: {
        id: 'TR_RECEIVE_ADDRESS_CONFIRMATION_ITEM_2_HEADING',
        defaultMessage: 'Paste address for verification',
    },
    TR_RECEIVE_ADDRESS_CONFIRMATION_ITEM_2_DESCRIPTION: {
        id: 'TR_RECEIVE_ADDRESS_CONFIRMATION_ITEM_2_DESCRIPTION',
        defaultMessage:
            "Paste it into the exchange, wallet, or platform where you'll use it, but wait before submitting.",
    },
    TR_RECEIVE_ADDRESS_CONFIRMATION_ITEM_3_HEADING: {
        id: 'TR_RECEIVE_ADDRESS_CONFIRMATION_ITEM_3_HEADING',
        defaultMessage: 'Verify address on your Trezor',
    },
    TR_RECEIVE_ADDRESS_CONFIRMATION_ITEM_3_DESCRIPTION: {
        id: 'TR_RECEIVE_ADDRESS_CONFIRMATION_ITEM_3_DESCRIPTION',
        defaultMessage:
            'Check that the pasted address matches the one on your Trezor. Only then can you safely confirm and use it to receive funds.',
    },
    TR_DISCOVERY_NEW_COINS: {
        id: 'TR_DISCOVERY_NEW_COINS',
        defaultMessage: 'Load networks',
    },
    TR_EVM_EXPLANATION_TITLE: {
        id: 'TR_EVM_EXPLANATION_TITLE',
        defaultMessage: '{network} is its own network',
    },
    TR_EVM_EXPLANATION_DESCRIPTION: {
        id: 'TR_EVM_EXPLANATION_DESCRIPTION',
        defaultMessage:
            "It shares the same address style as Ethereum but has its own unique coins and tokens that can't be used on other networks.",
    },
    TR_CONFIRM_EVM_EXPLANATION_RECEIVE_TITLE: {
        id: 'TR_CONFIRM_EVM_EXPLANATION_RECEIVE_TITLE',
        defaultMessage: 'Receive through the {network} network',
    },
    TR_CONFIRM_EVM_EXPLANATION_RECEIVE_DESCRIPTION_ETH: {
        id: 'TR_CONFIRM_EVM_EXPLANATION_RECEIVE_DESCRIPTION_ETH',
        defaultMessage:
            'Make sure you receive your crypto only through the Ethereum network. If coins or tokens are sent outside the Ethereum network (e.g., Polygon or Avalanche), you may not be able to access them.',
    },
    TR_CONFIRM_EVM_EXPLANATION_RECEIVE_DESCRIPTION_OTHER: {
        id: 'TR_CONFIRM_EVM_EXPLANATION_RECEIVE_DESCRIPTION_OTHER',
        defaultMessage:
            'Make sure you receive your crypto only through the {network} network. If coins or tokens are sent outside the {network} network, you may not be able to access them.',
    },
    TR_CONFIRM_EVM_EXPLANATION_SEND_TITLE: {
        id: 'TR_CONFIRM_EVM_EXPLANATION_SEND_TITLE',
        defaultMessage: 'Send through the {network} network',
    },
    TR_CONFIRM_EVM_EXPLANATION_SEND_DESCRIPTION: {
        id: 'TR_CONFIRM_EVM_EXPLANATION_SEND_DESCRIPTION',
        defaultMessage:
            'Make sure you send your assets only through the {network} network. If coins or tokens are sent outside the {network} network, the recipient may not be able to access them.',
    },
    TR_EVM_EXPLANATION_RECEIVE_FEE_DESCRIPTION: {
        id: 'TR_EVM_EXPLANATION_RECEIVE_FEE_DESCRIPTION',
        defaultMessage:
            "The network uses the same address format as Ethereum. You'll need {networkDisplaySymbol} on the {network} network to pay transaction fees.",
    },
    TR_TX_DATA_METHOD_NAME: {
        id: 'TR_TX_DATA_METHOD_NAME',
        defaultMessage: 'Method name',
    },
    TR_TX_DATA_METHOD: {
        id: 'TR_TX_DATA_METHOD',
        defaultMessage: 'Method data',
    },
    TR_TX_DATA_FUNCTION: {
        id: 'TR_TX_DATA_FUNCTION',
        defaultMessage: 'Function',
    },
    TR_TX_DATA_PARAMS: {
        id: 'TR_TX_DATA_PARAMS',
        defaultMessage: 'Params',
    },
    TR_TX_DATA_INPUT_DATA: {
        id: 'TR_TX_DATA_INPUT_DATA',
        defaultMessage: 'Input data',
    },
    TR_TX_DATA_CONTRACT: {
        id: 'TR_TX_DATA_CONTRACT',
        defaultMessage: 'Contract',
    },
    TR_TX_DATA_AUTHORIZED_CALLS: {
        id: 'TR_TX_DATA_AUTHORIZED_CALLS',
        defaultMessage: 'Authorized calls',
    },
    TR_FROM: {
        id: 'TR_FROM',
        defaultMessage: 'From',
    },
    TR_TO: {
        id: 'TR_TO',
        defaultMessage: 'To',
    },
    TR_EARN_STAKING_DETAIL_STAKED: {
        id: 'TR_EARN_STAKING_DETAIL_STAKED',
        defaultMessage: 'Staked',
    },
    TR_EARN_STAKING_DETAIL_STAKE_NOW: {
        id: 'TR_EARN_STAKING_DETAIL_STAKE_NOW',
        defaultMessage: 'Stake now',
    },
    TR_EARN_STAKING_DETAIL_STAKE_MORE: {
        id: 'TR_EARN_STAKING_DETAIL_STAKE_MORE',
        defaultMessage: 'Stake more',
    },
    TR_EARN_STAKING_DETAIL_UNSTAKE: {
        id: 'TR_EARN_STAKING_DETAIL_UNSTAKE',
        defaultMessage: 'Unstake',
    },
    TR_EARN_STAKING_DETAIL_RATE: {
        id: 'TR_EARN_STAKING_DETAIL_RATE',
        defaultMessage: 'Rate',
    },
    TR_EARN_STAKING_DETAIL_APY: {
        id: 'TR_EARN_STAKING_DETAIL_APY',
        defaultMessage: '{percent} APY',
        description: 'An exact staking rate, as 0 % of a provider that pays nothing',
    },
    TR_EARN_STAKING_DETAIL_APR: {
        id: 'TR_EARN_STAKING_DETAIL_APR',
        defaultMessage: '{percent} APR',
        description: 'An exact staking rate, as 0 % of a provider that pays nothing',
    },
    TR_EARN_STAKING_DETAIL_ESTIMATED_YEARLY_REWARDS: {
        id: 'TR_EARN_STAKING_DETAIL_ESTIMATED_YEARLY_REWARDS',
        defaultMessage: 'Estimated yearly rewards',
    },
    TR_EARN_STAKING_DETAIL_YEARLY_REWARDS_EXCLUDES_UNRATED: {
        id: 'TR_EARN_STAKING_DETAIL_YEARLY_REWARDS_EXCLUDES_UNRATED',
        defaultMessage: 'Excludes {amount} {symbol} staked at an unknown rate.',
        description:
            'Part of the stake, as Tron votes for a representative outside the offered ones, earns at a rate Suite cannot tell, so the yearly estimate leaves it out',
    },
    TR_EARN_STAKING_DETAIL_TOTAL_REWARDS: {
        id: 'TR_EARN_STAKING_DETAIL_TOTAL_REWARDS',
        defaultMessage: 'Total rewards',
    },
    TR_STAKE_RESTAKED_BADGE: {
        id: 'TR_STAKE_RESTAKED_BADGE',
        defaultMessage: 'Restaked',
    },
    TR_EARN_STAKING_DETAIL_NEXT_REWARD_PAYOUT: {
        id: 'TR_EARN_STAKING_DETAIL_NEXT_REWARD_PAYOUT',
        defaultMessage: 'Next reward payout',
    },
    TR_EARN_STAKING_DETAIL_REWARD_CYCLE: {
        id: 'TR_EARN_STAKING_DETAIL_REWARD_CYCLE',
        defaultMessage: 'Reward cycle',
    },
    TR_EARN_STAKING_DETAIL_TRON_REPRESENTATIVES: {
        id: 'TR_EARN_STAKING_DETAIL_TRON_REPRESENTATIVES',
        defaultMessage: 'Representatives',
    },
    TR_EARN_STAKING_DETAIL_TRON_REPRESENTATIVES_SELECTED: {
        id: 'TR_EARN_STAKING_DETAIL_TRON_REPRESENTATIVES_SELECTED',
        defaultMessage: '{count} selected',
    },
    TR_EARN_STAKING_DETAIL_PROVIDER: {
        id: 'TR_EARN_STAKING_DETAIL_PROVIDER',
        defaultMessage: 'Provider',
    },
    TR_EARN_STAKING_DETAIL_PRODUCT: {
        id: 'TR_EARN_STAKING_DETAIL_PRODUCT',
        defaultMessage: 'Product',
    },
    TR_EARN_STAKING_DETAIL_PRODUCT_NATIVE_TOOLTIP: {
        id: 'TR_EARN_STAKING_DETAIL_PRODUCT_NATIVE_TOOLTIP',
        defaultMessage:
            'Your coins stay in your wallet, secured by your own keys. You only delegate staking rights to a validator, and it can never move or spend your funds.',
    },
    TR_EARN_STAKING_DETAIL_PRODUCT_POOLED_TOOLTIP: {
        id: 'TR_EARN_STAKING_DETAIL_PRODUCT_POOLED_TOOLTIP',
        defaultMessage:
            'Your {symbol} is deposited into a staking pool’s smart contract and combined with other stakers’ funds. You can request unstaking at any time. Your {symbol} becomes available to claim after the exit period.',
    },
    TR_EARN_STAKING_DETAIL_TOTAL_REWARDS_TOOLTIP: {
        id: 'TR_EARN_STAKING_DETAIL_TOTAL_REWARDS_TOOLTIP',
        defaultMessage: 'Automatically restaked and already counted in your staked balance.',
    },
    TR_EARN_STAKING_DETAIL_TOTAL_REWARDS_SOLANA_TOOLTIP: {
        id: 'TR_EARN_STAKING_DETAIL_TOTAL_REWARDS_SOLANA_TOOLTIP',
        defaultMessage:
            "Automatically restaked in your stake accounts. The total comes from the account's rewards history, so it can include rewards of stake you have since withdrawn.",
    },
    TR_EARN_STAKING_DETAIL_VOTING_DELEGATION: {
        id: 'TR_EARN_STAKING_DETAIL_VOTING_DELEGATION',
        defaultMessage: 'Voting delegation',
    },
    TR_EARN_STAKING_DETAIL_TRON_UNASSIGNED_VOTES_BANNER: {
        id: 'TR_EARN_STAKING_DETAIL_TRON_UNASSIGNED_VOTES_BANNER',
        defaultMessage:
            '{count, plural, one {You have # unused vote that isn’t earning rewards.} other {You have # unused votes that aren’t earning rewards.}}',
    },
    TR_EARN_STAKING_DETAIL_TRON_UNASSIGNED_VOTES_BANNER_VOTE: {
        id: 'TR_EARN_STAKING_DETAIL_TRON_UNASSIGNED_VOTES_BANNER_VOTE',
        defaultMessage: 'Vote',
    },
    TR_EARN_STAKING_DETAIL_UNSTAKED_AND_READY_TO_CLAIM: {
        id: 'TR_EARN_STAKING_DETAIL_UNSTAKED_AND_READY_TO_CLAIM',
        defaultMessage: 'Unstaked and ready to claim',
    },
    TR_EARN_STAKING_DETAIL_UNSTAKED_AND_READY_TO_WITHDRAW: {
        id: 'TR_EARN_STAKING_DETAIL_UNSTAKED_AND_READY_TO_WITHDRAW',
        defaultMessage: 'Unstaked and ready to withdraw',
    },
    TR_EARN_STAKING_DETAIL_STAKING_REWARDS: {
        id: 'TR_EARN_STAKING_DETAIL_STAKING_REWARDS',
        defaultMessage: 'Staking rewards',
    },
    TR_EARN_STAKING_DETAIL_CUSTOM_DREP: {
        id: 'TR_EARN_STAKING_DETAIL_CUSTOM_DREP',
        defaultMessage: 'Custom DRep',
    },
    TR_EARN_STAKING_DETAIL_LEAVING_STAKING_POOL: {
        id: 'TR_EARN_STAKING_DETAIL_LEAVING_STAKING_POOL',
        defaultMessage: 'Leaving staking pool',
    },
    TR_EARN_STAKING_DETAIL_LEAVING_STAKING_POOL_DAYS: {
        id: 'TR_EARN_STAKING_DETAIL_LEAVING_STAKING_POOL_DAYS',
        defaultMessage: 'Leaving staking pool (~{count, plural, one {# day} other {# days}})',
    },
    TR_EARN_STAKING_DETAIL_STAKING_DEACTIVATION: {
        id: 'TR_EARN_STAKING_DETAIL_STAKING_DEACTIVATION',
        defaultMessage: 'Staking deactivation',
    },
    TR_EARN_STAKING_DETAIL_STAKING_DEACTIVATION_DAYS: {
        id: 'TR_EARN_STAKING_DETAIL_STAKING_DEACTIVATION_DAYS',
        defaultMessage: 'Staking deactivation (~{count, plural, one {# day} other {# days}})',
    },
    TR_EARN_STAKING_DETAIL_TOTAL_STAKE_PENDING: {
        id: 'TR_EARN_STAKING_DETAIL_TOTAL_STAKE_PENDING',
        defaultMessage: 'Pending stake',
    },
    TR_EARN_STAKING_DETAIL_ENTRY_PERIOD: {
        id: 'TR_EARN_STAKING_DETAIL_ENTRY_PERIOD',
        defaultMessage: 'Entry period',
    },
    TR_EARN_STAKING_DETAIL_ENTRY_PERIOD_DAYS: {
        id: 'TR_EARN_STAKING_DETAIL_ENTRY_PERIOD_DAYS',
        defaultMessage: 'Entry period (~{count, plural, one {# day} other {# days}})',
    },
    TR_EARN_STAKING_DETAIL_STAKING_ACTIVATION_DAYS: {
        id: 'TR_EARN_STAKING_DETAIL_STAKING_ACTIVATION_DAYS',
        defaultMessage: 'Staking activation (~{count, plural, one {# day} other {# days}})',
    },
    TR_EARN_STAKING_DETAIL_DELEGATION_ACTIVATING: {
        id: 'TR_EARN_STAKING_DETAIL_DELEGATION_ACTIVATING',
        defaultMessage: 'Delegation activating',
    },
    TR_EARN_STAKING_DETAIL_AWAITING_FIRST_REWARD: {
        id: 'TR_EARN_STAKING_DETAIL_AWAITING_FIRST_REWARD',
        defaultMessage: 'Waiting for the first reward',
    },
    TR_EARN_STAKING_DETAIL_ACTIVATING_STAKE: {
        id: 'TR_EARN_STAKING_DETAIL_ACTIVATING_STAKE',
        defaultMessage: 'Activating stake',
    },
    TR_EARN_STAKING_DETAIL_STAKE_ACTIVATED: {
        id: 'TR_EARN_STAKING_DETAIL_STAKE_ACTIVATED',
        defaultMessage: 'Stake activated',
    },
    TR_EARN_STAKING_DETAIL_FIRST_REWARD: {
        id: 'TR_EARN_STAKING_DETAIL_FIRST_REWARD',
        defaultMessage: 'First reward',
    },
    TR_EARN_STAKING_DETAIL_USUALLY_DAYS_AFTER_DELEGATION: {
        id: 'TR_EARN_STAKING_DETAIL_USUALLY_DAYS_AFTER_DELEGATION',
        defaultMessage: 'Usually {minDays}–{maxDays} days after delegation',
    },
    TR_EARN_STAKING_DETAIL_DEPOSIT_REFUNDED_INSTANTLY: {
        id: 'TR_EARN_STAKING_DETAIL_DEPOSIT_REFUNDED_INSTANTLY',
        defaultMessage: 'Deposit refunded and rewards paid to account (instantly)',
    },
    TR_EARN_STAKING_DETAIL_STAKED_AND_RECEIVING_REWARDS: {
        id: 'TR_EARN_STAKING_DETAIL_STAKED_AND_RECEIVING_REWARDS',
        defaultMessage: 'Staked & receiving rewards',
    },
    TR_EARN_STAKING_DETAIL_NOTHING_TO_UNSTAKE: {
        id: 'TR_EARN_STAKING_DETAIL_NOTHING_TO_UNSTAKE',
        defaultMessage: 'Nothing to unstake',
    },
    TR_EARN_STAKING_DETAIL_STAKED_ELSEWHERE_TITLE: {
        id: 'TR_EARN_STAKING_DETAIL_STAKED_ELSEWHERE_TITLE',
        defaultMessage: "You're staking outside of Trezor Suite",
    },
    TR_EARN_STAKING_DETAIL_STAKED_ELSEWHERE_TEXT: {
        id: 'TR_EARN_STAKING_DETAIL_STAKED_ELSEWHERE_TEXT',
        defaultMessage: '{amount} (≈ {fiatAmount}) is currently staked elsewhere.',
    },
    TR_EARN_STAKING_DETAIL_STAKED_ELSEWHERE_TEXT_WITHOUT_FIAT: {
        id: 'TR_EARN_STAKING_DETAIL_STAKED_ELSEWHERE_TEXT_WITHOUT_FIAT',
        defaultMessage: '{amount} is currently staked elsewhere.',
    },
    TR_EARN_STAKING_DETAIL_EARN_MORE_TITLE: {
        id: 'TR_EARN_STAKING_DETAIL_EARN_MORE_TITLE',
        defaultMessage: 'Earn more by staking',
    },
    TR_EARN_STAKING_DETAIL_EARN_MORE_AVAILABLE: {
        id: 'TR_EARN_STAKING_DETAIL_EARN_MORE_AVAILABLE',
        defaultMessage: '{amount} available',
    },
    TR_EARN_STAKING_DETAIL_EARN_MORE_A_YEAR: {
        id: 'TR_EARN_STAKING_DETAIL_EARN_MORE_A_YEAR',
        defaultMessage: '+{amount} a year',
    },
    TR_EARN_STAKING_DETAIL_EARN_MORE_CRYPTO: {
        id: 'TR_EARN_STAKING_DETAIL_EARN_MORE_CRYPTO',
        defaultMessage: '+{amount}',
    },
    TR_EARN_STAKING_DETAIL_STAKED_IN_FULL_AUTOMATICALLY: {
        id: 'TR_EARN_STAKING_DETAIL_STAKED_IN_FULL_AUTOMATICALLY',
        defaultMessage: 'Staked in full automatically. Spend anytime.',
    },
    TR_EARN_STAKING_DETAIL_CHANGE_PROVIDER: {
        id: 'TR_EARN_STAKING_DETAIL_CHANGE_PROVIDER',
        defaultMessage: 'Change provider',
    },
    TR_EARN_STAKING_DETAIL_CHANGE_PROVIDER_NEEDS_BALANCE: {
        id: 'TR_EARN_STAKING_DETAIL_CHANGE_PROVIDER_NEEDS_BALANCE',
        defaultMessage: 'Add some {displaySymbol} to cover the network fee for changing provider.',
    },
    TR_EARN_STAKING_DETAIL_NOT_EARNING_TITLE: {
        id: 'TR_EARN_STAKING_DETAIL_NOT_EARNING_TITLE',
        defaultMessage: "You're not earning rewards",
    },
    TR_EARN_STAKING_DETAIL_OUTDATED_PROVIDER_TEXT: {
        id: 'TR_EARN_STAKING_DETAIL_OUTDATED_PROVIDER_TEXT',
        defaultMessage: 'Your provider has stopped sharing staking rewards with you.',
    },
    TR_EARN_STAKING_DETAIL_NO_STAKE_POOL_TEXT: {
        id: 'TR_EARN_STAKING_DETAIL_NO_STAKE_POOL_TEXT',
        defaultMessage: "Your {displaySymbol} isn't delegated to an active staking pool.",
    },
    TR_EARN_STAKING_DETAIL_EXTERNAL_PROVIDER_TITLE: {
        id: 'TR_EARN_STAKING_DETAIL_EXTERNAL_PROVIDER_TITLE',
        defaultMessage: 'Staked with another provider',
    },
    TR_EARN_STAKING_DETAIL_EXTERNAL_PROVIDER_TEXT: {
        id: 'TR_EARN_STAKING_DETAIL_EXTERNAL_PROVIDER_TEXT',
        defaultMessage: "Your {displaySymbol} is delegated to a pool Trezor Suite doesn't offer.",
    },
    TR_EARN_STAKING_DETAIL_SWITCH_PROVIDER_TO_START_EARNING: {
        id: 'TR_EARN_STAKING_DETAIL_SWITCH_PROVIDER_TO_START_EARNING',
        defaultMessage: 'Switch provider to start earning',
    },
    TR_EARN_STAKING_DETAIL_SWITCH_PROVIDER_TO_EARN_WITH: {
        id: 'TR_EARN_STAKING_DETAIL_SWITCH_PROVIDER_TO_EARN_WITH',
        defaultMessage: 'Switch provider to earn with {providerName}',
    },
    TR_EARN_STAKING_DETAIL_SWITCH_PROVIDER_RATE: {
        id: 'TR_EARN_STAKING_DETAIL_SWITCH_PROVIDER_RATE',
        defaultMessage: 'Get {rate}',
    },
    TR_EARN_STAKING_DETAIL_EARN_TITLE: {
        id: 'TR_EARN_STAKING_DETAIL_EARN_TITLE',
        defaultMessage: 'Earn by staking',
    },
    TR_EARN_STAKING_DETAIL_EARN_A_YEAR: {
        id: 'TR_EARN_STAKING_DETAIL_EARN_A_YEAR',
        defaultMessage: '{amount} a year',
    },
    TR_EARN_STAKING_DETAIL_EARN_NETWORK_FEE_APPLIES: {
        id: 'TR_EARN_STAKING_DETAIL_EARN_NETWORK_FEE_APPLIES',
        defaultMessage: 'Network fee applies',
    },
    TR_EARN_STAKING_DETAIL_EARN_NETWORK_FEE_MAY_APPLY: {
        id: 'TR_EARN_STAKING_DETAIL_EARN_NETWORK_FEE_MAY_APPLY',
        defaultMessage: 'Network fee may apply',
        description: 'Tron can pay the fee with free Bandwidth instead of TRX',
    },
    TR_EARN_STAKING_DETAIL_EARN_MINIMUM_STAKE: {
        id: 'TR_EARN_STAKING_DETAIL_EARN_MINIMUM_STAKE',
        defaultMessage: 'Minimum stake',
    },
    TR_EARN_DEFI_YIELD: {
        id: 'TR_EARN_DEFI_YIELD',
        defaultMessage: 'DeFi Yield',
    },
    TR_EARN_YIELD_VAULT_DETAIL_TOKEN_BALANCE: {
        id: 'TR_EARN_YIELD_VAULT_DETAIL_TOKEN_BALANCE',
        defaultMessage: 'Token balance',
    },
    TR_EARN_YIELD_VAULT_DETAIL_DEPOSIT_NOW: {
        id: 'TR_EARN_YIELD_VAULT_DETAIL_DEPOSIT_NOW',
        defaultMessage: 'Deposit now',
    },
    TR_EARN_YIELD_VAULT_DETAIL_DEPOSIT_MORE: {
        id: 'TR_EARN_YIELD_VAULT_DETAIL_DEPOSIT_MORE',
        defaultMessage: 'Deposit more',
    },
    TR_EARN_YIELD_VAULT_DETAIL_WITHDRAW: {
        id: 'TR_EARN_YIELD_VAULT_DETAIL_WITHDRAW',
        defaultMessage: 'Withdraw',
    },
    TR_EARN_YIELD_VAULT_DETAIL_BUY: {
        id: 'TR_EARN_YIELD_VAULT_DETAIL_BUY',
        defaultMessage: 'Buy',
    },
    TR_EARN_YIELD_VAULT_DETAIL_APY: {
        id: 'TR_EARN_YIELD_VAULT_DETAIL_APY',
        defaultMessage: 'APY',
    },
    TR_EARN_YIELD_VAULT_DETAIL_ESIMATED_YEARLY_REWARDS: {
        id: 'TR_EARN_YIELD_VAULT_DETAIL_ESIMATED_YEARLY_REWARDS',
        defaultMessage: 'Estimated yearly rewards',
    },
    TR_EARN_YIELD_VAULT_DETAIL_REWARD_PAYOUT: {
        id: 'TR_EARN_YIELD_VAULT_DETAIL_REWARD_PAYOUT',
        defaultMessage: 'Reward payout',
    },
    TR_EARN_YIELD_VAULT_DETAIL_EVERY_BLOCK: {
        id: 'TR_EARN_YIELD_VAULT_DETAIL_EVERY_BLOCK',
        defaultMessage: 'Every block',
    },
    TR_EARN_YIELD_VAULT_DETAIL_REPRESENTS: {
        id: 'TR_EARN_YIELD_VAULT_DETAIL_REPRESENTS',
        defaultMessage: 'Represents',
    },
    TR_EARN_YIELD_VAULT_DETAIL_PROVIDER: {
        id: 'TR_EARN_YIELD_VAULT_DETAIL_PROVIDER',
        defaultMessage: 'Provider',
    },
    TR_EARN_YIELD_VAULT_DETAIL_VAULT: {
        id: 'TR_EARN_YIELD_VAULT_DETAIL_VAULT',
        defaultMessage: 'Vault',
    },
    TR_EARN_YIELD_VAULT_DETAIL_EARN_MORE_TITLE: {
        id: 'TR_EARN_YIELD_VAULT_DETAIL_EARN_MORE_TITLE',
        defaultMessage: 'Earn more by depositing',
    },
    TR_EARN_YIELD_VAULT_DETAIL_EARN_MORE_AVAILABLE: {
        id: 'TR_EARN_YIELD_VAULT_DETAIL_EARN_MORE_AVAILABLE',
        defaultMessage: '{amount} available',
    },
    TR_EARN_YIELD_VAULT_DETAIL_EARN_MORE_A_YEAR: {
        id: 'TR_EARN_YIELD_VAULT_DETAIL_EARN_MORE_A_YEAR',
        defaultMessage: '+{amount} a year',
    },
    TR_EARN_YIELD_VAULT_DETAIL_REWARDS_WITH_BONUS: {
        id: 'TR_EARN_YIELD_VAULT_DETAIL_REWARDS_WITH_BONUS',
        defaultMessage: '{rewards} and {bonusRewards}',
    },
    TR_EARN_YIELD_VAULT_DETAIL_EARN_MORE_CRYPTO: {
        id: 'TR_EARN_YIELD_VAULT_DETAIL_EARN_MORE_CRYPTO',
        defaultMessage: '+{amount}',
    },
    TR_EARN_YIELD_VAULT_DETAIL_EARN_TITLE: {
        id: 'TR_EARN_YIELD_VAULT_DETAIL_EARN_TITLE',
        defaultMessage: 'Earn by depositing',
    },
    TR_EARN_YIELD_VAULT_DETAIL_EARN_A_YEAR: {
        id: 'TR_EARN_YIELD_VAULT_DETAIL_EARN_A_YEAR',
        defaultMessage: '{amount} a year',
    },
    TR_EARN_YIELD_VAULT_DETAIL_EARN_CRYPTO: {
        id: 'TR_EARN_YIELD_VAULT_DETAIL_EARN_CRYPTO',
        defaultMessage: '{amount}',
    },
    TR_EARN_STAKING: {
        id: 'TR_EARN_STAKING',
        defaultMessage: 'Staking',
    },
    TR_EARN_STAKING_DASHBOARD_TEXT: {
        id: 'TR_EARN_STAKING_DASHBOARD_TEXT',
        defaultMessage: 'Stake your crypto to help secure the network and earn rewards in return.',
    },
    TR_EARN_DEFI_YIELD_DASHBOARD_TEXT: {
        id: 'TR_EARN_DEFI_YIELD_DASHBOARD_TEXT',
        defaultMessage: 'Put your assets to work and earn yield.',
    },
    TR_EARN_YIELD_DASHBOARD_DEPOSIT_MORE: {
        id: 'TR_EARN_YIELD_DASHBOARD_DEPOSIT_MORE',
        defaultMessage: 'Deposit more',
    },
    TR_EARN_YIELD_MAXIMUM_DEPOSITED: {
        id: 'TR_EARN_YIELD_MAXIMUM_DEPOSITED',
        defaultMessage: 'Maximum deposited',
    },
    TR_EARN_YIELD_DASHBOARD_WITHDRAW: {
        id: 'TR_EARN_YIELD_DASHBOARD_WITHDRAW',
        defaultMessage: 'Withdraw',
    },
    TR_EARN_YIELD_WITHDRAW: {
        id: 'TR_EARN_YIELD_WITHDRAW',
        defaultMessage: 'Withdraw',
    },
    TR_EARN_YIELD_WITHDRAW_TITLE: {
        id: 'TR_EARN_YIELD_WITHDRAW_TITLE',
        defaultMessage: 'Withdraw',
    },
    TR_EARN_YIELD_REDEEM: {
        id: 'TR_EARN_YIELD_REDEEM',
        defaultMessage: 'Redeem',
    },
    TR_EARN_YIELD_DASHBOARD_DEPOSIT_NOW: {
        id: 'TR_EARN_YIELD_DASHBOARD_DEPOSIT_NOW',
        defaultMessage: 'Deposit now',
    },
    TR_EARN_YIELD_WRAP_TITLE: {
        id: 'TR_EARN_YIELD_WRAP_TITLE',
        defaultMessage: 'Wrap {nativeSymbol} to {tokenSymbol}',
    },
    TR_EARN_YIELD_WRAP_DESCRIPTION: {
        id: 'TR_EARN_YIELD_WRAP_DESCRIPTION',
        defaultMessage:
            "Wrap the {nativeSymbol} you want to deposit — it's 1:1, and you can unwrap anytime.",
    },
    TR_EARN_YIELD_WRAP_AMOUNT: {
        id: 'TR_EARN_YIELD_WRAP_AMOUNT',
        defaultMessage: 'Amount to wrap',
    },
    TR_EARN_YIELD_AVAILABLE_TO_WRAP: {
        id: 'TR_EARN_YIELD_AVAILABLE_TO_WRAP',
        defaultMessage: 'Available to wrap',
    },
    TR_EARN_YIELD_WRAP_RESERVE_RECOMMENDED: {
        id: 'TR_EARN_YIELD_WRAP_RESERVE_RECOMMENDED',
        defaultMessage:
            'We recommend leaving {amount} {nativeSymbol} so you can pay future network fees.',
    },
    TR_EARN_YIELD_WRAP_RESERVE_KEPT: {
        id: 'TR_EARN_YIELD_WRAP_RESERVE_KEPT',
        defaultMessage: 'We left {amount} {nativeSymbol} so you can pay future network fees.',
    },
    TR_EARN_YIELD_INSUFFICIENT_FEE_RESERVE: {
        id: 'TR_EARN_YIELD_INSUFFICIENT_FEE_RESERVE',
        defaultMessage: 'You need at least {amount} {nativeSymbol} to cover the network fees.',
    },
    TR_EARN_YIELD_FEE_RESERVE_TOP_UP_RECOMMENDED: {
        id: 'TR_EARN_YIELD_FEE_RESERVE_TOP_UP_RECOMMENDED',
        defaultMessage:
            'We recommend holding at least {amount} {nativeSymbol} to cover future network fees, including withdrawal.',
    },
    TR_EARN_YIELD_WRAP_RECEIVING: {
        id: 'TR_EARN_YIELD_WRAP_RECEIVING',
        defaultMessage: 'Receiving',
    },
    TR_EARN_YIELD_WRAP_SUBMIT: {
        id: 'TR_EARN_YIELD_WRAP_SUBMIT',
        defaultMessage: 'Wrap {nativeSymbol}',
    },
    TR_EARN_YIELD_UNWRAP_TITLE: {
        id: 'TR_EARN_YIELD_UNWRAP_TITLE',
        defaultMessage: 'Unwrap {tokenSymbol} to {nativeSymbol}',
    },
    TR_EARN_YIELD_UNWRAP_DESCRIPTION: {
        id: 'TR_EARN_YIELD_UNWRAP_DESCRIPTION',
        defaultMessage:
            "You can also unwrap {tokenSymbol} anytime in your {networkName} account's token list.",
    },
    TR_EARN_YIELD_UNWRAP_ASSET_DETAIL_DESCRIPTION: {
        id: 'TR_EARN_YIELD_UNWRAP_ASSET_DETAIL_DESCRIPTION',
        defaultMessage: 'You can always unwrap {tokenSymbol} later from its asset detail page.',
    },
    TR_EARN_YIELD_UNWRAP_AMOUNT: {
        id: 'TR_EARN_YIELD_UNWRAP_AMOUNT',
        defaultMessage: 'Amount to unwrap',
    },
    TR_EARN_YIELD_UNWRAP_SUBMIT: {
        id: 'TR_EARN_YIELD_UNWRAP_SUBMIT',
        defaultMessage: 'Unwrap {tokenSymbol}',
    },
    TR_UNWRAP_NATIVE_TOKEN: {
        id: 'TR_UNWRAP_NATIVE_TOKEN',
        defaultMessage: 'Unwrap',
    },
    TR_WRAP_COMPLETE_HEADING: {
        id: 'TR_WRAP_COMPLETE_HEADING',
        defaultMessage: 'Wrapping complete',
    },
    TR_WRAP_COMPLETE_DESCRIPTION: {
        id: 'TR_WRAP_COMPLETE_DESCRIPTION',
        defaultMessage: 'Your {nativeSymbol} was wrapped to {tokenSymbol}.',
    },
    TR_UNWRAP_COMPLETE_HEADING: {
        id: 'TR_UNWRAP_COMPLETE_HEADING',
        defaultMessage: 'Unwrapping complete',
    },
    TR_UNWRAP_COMPLETE_DESCRIPTION: {
        id: 'TR_UNWRAP_COMPLETE_DESCRIPTION',
        defaultMessage: 'Your {tokenSymbol} was unwrapped to {nativeSymbol}.',
    },
    TR_EARN_YIELD_WITHDRAW_ASSETS: {
        id: 'TR_EARN_YIELD_WITHDRAW_ASSETS',
        defaultMessage: 'Withdraw assets',
    },
    TR_EARN_YIELD_SELECT_AMOUNT_AND_APPROVE: {
        id: 'TR_EARN_YIELD_SELECT_AMOUNT_AND_APPROVE',
        defaultMessage: 'Select amount & approve',
    },
    TR_EARN_YIELD_APPROVE: {
        id: 'TR_EARN_YIELD_APPROVE',
        defaultMessage: 'Approve',
    },
    TR_EARN_YIELD_DEPOSIT: {
        id: 'TR_EARN_YIELD_DEPOSIT',
        defaultMessage: 'Deposit',
    },
    TR_EARN_YIELD_DEPOSIT_BUTTON: {
        id: 'TR_EARN_YIELD_DEPOSIT_BUTTON',
        defaultMessage: 'Deposit',
    },
    TR_EARN_YIELD_BADGE_RATE: {
        id: 'TR_EARN_YIELD_BADGE_RATE',
        defaultMessage: '{apy}% APY',
    },
    TR_EARN_YIELD_BADGE_RATE_APR: {
        id: 'TR_EARN_YIELD_BADGE_RATE_APR',
        defaultMessage: '{apr}% APR',
    },
    TR_EARN_YIELD_BADGE_UP_TO_RATE: {
        id: 'TR_EARN_YIELD_BADGE_UP_TO_RATE',
        defaultMessage: 'up to {apy}% APY',
    },
    TR_EARN_YIELD_BADGE_UP_TO_RATE_APR: {
        id: 'TR_EARN_YIELD_BADGE_UP_TO_RATE_APR',
        defaultMessage: 'up to {apr}% APR',
    },
    TR_EARN_YIELD_APY_SOURCE_LENDING_INTEREST: {
        id: 'TR_EARN_YIELD_APY_SOURCE_LENDING_INTEREST',
        defaultMessage: 'Automatically added and compounded.',
    },
    TR_EARN_YIELD_APY_SOURCE_PROTOCOL_INCENTIVE: {
        id: 'TR_EARN_YIELD_APY_SOURCE_PROTOCOL_INCENTIVE',
        defaultMessage:
            'Bonus rewards are offered for a limited time and claimed separately in the Earn tab.',
    },
    TR_EARN_YIELD_APY_TOOLTIP_FOOTER: {
        id: 'TR_EARN_YIELD_APY_TOOLTIP_FOOTER',
        defaultMessage: 'APY rate can change over time',
    },
    TR_EARN_YIELD_APY_APR_TOOLTIP_FOOTER: {
        id: 'TR_EARN_YIELD_APY_APR_TOOLTIP_FOOTER',
        defaultMessage: 'APY and APR rates can change over time',
    },
    TR_EARN_YIELD_RATE_APY: {
        id: 'TR_EARN_YIELD_RATE_APY',
        defaultMessage: '+{rate}% APY',
    },
    TR_EARN_YIELD_RATE_APR: {
        id: 'TR_EARN_YIELD_RATE_APR',
        defaultMessage: '+{rate}% APR',
    },
    TR_EARN_STAKING_APY_TOOLTIP: {
        id: 'TR_EARN_STAKING_APY_TOOLTIP',
        defaultMessage: 'Annual percentage yield (APY)',
    },
    TR_EARN_STAKING_APR_TOOLTIP: {
        id: 'TR_EARN_STAKING_APR_TOOLTIP',
        defaultMessage: 'Annual percentage rate (APR)',
    },
    TR_EARN_STAKING_APY_DESCRIPTION: {
        id: 'TR_EARN_STAKING_APY_DESCRIPTION',
        defaultMessage: 'Estimates yearly staking rewards with compounding.',
    },
    TR_EARN_STAKING_APR_DESCRIPTION: {
        id: 'TR_EARN_STAKING_APR_DESCRIPTION',
        defaultMessage: 'Estimates yearly staking rewards without compounding.',
    },
    TR_EARN_STAKING_APY_TOOLTIP_FOOTER: {
        id: 'TR_EARN_STAKING_APY_TOOLTIP_FOOTER',
        defaultMessage: 'APY may change over time.',
    },
    TR_EARN_STAKING_APR_TOOLTIP_FOOTER: {
        id: 'TR_EARN_STAKING_APR_TOOLTIP_FOOTER',
        defaultMessage: 'APR may change over time.',
    },
    TR_EARN_YIELD_AMOUNT_TO_WITHDRAW: {
        id: 'TR_EARN_YIELD_AMOUNT_TO_WITHDRAW',
        defaultMessage: 'Withdrawal amount',
    },
    TR_EARN_YIELD_WITHDRAWN: {
        id: 'TR_EARN_YIELD_WITHDRAWN',
        defaultMessage: 'Withdrawn',
    },
    TR_EARN_YIELD_APPROVED_AMOUNT: {
        id: 'TR_EARN_YIELD_APPROVED_AMOUNT',
        defaultMessage: 'Approved amount',
    },
    TR_EARN_YIELD_ALLOWANCE_FETCH_FAILED: {
        id: 'TR_EARN_YIELD_ALLOWANCE_FETCH_FAILED',
        defaultMessage: 'Failed to fetch the approved amount.',
    },
    TR_EARN_YIELD_DEPOSIT_COMPLETE: {
        id: 'TR_EARN_YIELD_DEPOSIT_COMPLETE',
        defaultMessage: 'Deposit complete',
    },
    TR_EARN_YIELD_WITHDRAW_COMPLETE: {
        id: 'TR_EARN_YIELD_WITHDRAW_COMPLETE',
        defaultMessage: 'Withdrawal complete',
    },
    TR_EARN_YIELD_DEPOSIT_COMPLETE_DESCRIPTION: {
        id: 'TR_EARN_YIELD_DEPOSIT_COMPLETE_DESCRIPTION',
        defaultMessage: 'Your deposit is now earning yield in the vault.',
    },
    TR_EARN_YIELD_WITHDRAW_COMPLETE_DESCRIPTION: {
        id: 'TR_EARN_YIELD_WITHDRAW_COMPLETE_DESCRIPTION',
        defaultMessage: '{displaySymbol} is now available in your account.',
    },
    TR_EARN_YIELD_CLAIM_COMPLETE: {
        id: 'TR_EARN_YIELD_CLAIM_COMPLETE',
        defaultMessage: 'Claim complete',
    },
    TR_EARN_YIELD_CLAIM_COMPLETE_DESCRIPTION: {
        id: 'TR_EARN_YIELD_CLAIM_COMPLETE_DESCRIPTION',
        defaultMessage: 'Bonus rewards added to your balance.',
    },
    TR_EARN_YIELD_BONUS_REWARDS: {
        id: 'TR_EARN_YIELD_BONUS_REWARDS',
        defaultMessage: 'Bonus rewards',
    },
    TR_EARN_YIELD_STATUS: {
        id: 'TR_EARN_YIELD_STATUS',
        defaultMessage: 'Status',
    },
    TR_EARN_YIELD_COMPLETED: {
        id: 'TR_EARN_YIELD_COMPLETED',
        defaultMessage: 'Completed',
    },
    TR_EARN_YIELD_DEPOSITED: {
        id: 'TR_EARN_YIELD_DEPOSITED',
        defaultMessage: 'Deposited',
    },
    TR_EARN_BACK_TO_OVERVIEW: {
        id: 'TR_EARN_BACK_TO_OVERVIEW',
        defaultMessage: 'Back to overview',
    },
    TR_EARN_YIELD_DEPOSIT_DISABLED: {
        id: 'TR_EARN_YIELD_DEPOSIT_DISABLED',
        defaultMessage: 'Deposit is currently disabled.',
    },
    TR_EARN_YIELD_WITHDRAW_DISABLED: {
        id: 'TR_EARN_YIELD_WITHDRAW_DISABLED',
        defaultMessage: 'Withdrawal is currently disabled.',
    },
    TR_EARN_YIELD_MAX_WITHDRAW_INFO: {
        id: 'TR_EARN_YIELD_MAX_WITHDRAW_INFO',
        defaultMessage:
            'Amount switched to {receiptTokenSymbol} to withdraw your entire balance, including yield earned up to the moment the transaction is processed.',
    },
    TR_EARN_YIELD_CLAIM_DISABLED: {
        id: 'TR_EARN_YIELD_CLAIM_DISABLED',
        defaultMessage: 'Claim is currently disabled.',
    },
    TR_EARN_YIELD_WRAP_DISABLED: {
        id: 'TR_EARN_YIELD_WRAP_DISABLED',
        defaultMessage: 'Wrapping is currently disabled.',
    },
    TR_EARN_YIELD_UNWRAP_DISABLED: {
        id: 'TR_EARN_YIELD_UNWRAP_DISABLED',
        defaultMessage: 'Unwrapping is currently disabled.',
    },
    TR_EARN_YIELD_PENDING_DEPOSIT: {
        id: 'TR_EARN_YIELD_PENDING_DEPOSIT',
        defaultMessage: 'Confirming deposit…',
    },
    TR_EARN_YIELD_PENDING_WITHDRAW: {
        id: 'TR_EARN_YIELD_PENDING_WITHDRAW',
        defaultMessage: 'Confirming withdrawal…',
    },
    TR_EARN_YIELD_PENDING_WRAP: {
        id: 'TR_EARN_YIELD_PENDING_WRAP',
        defaultMessage: 'Confirming wrap…',
    },
    TR_EARN_YIELD_PENDING_UNWRAP: {
        id: 'TR_EARN_YIELD_PENDING_UNWRAP',
        defaultMessage: 'Confirming unwrap…',
    },
    TR_EARN_YIELD_PENDING_CLAIM: {
        id: 'TR_EARN_YIELD_PENDING_CLAIM',
        defaultMessage: 'Confirming claim…',
    },
    TR_EARN_YIELD_APPROVAL_TOO_LOW: {
        id: 'TR_EARN_YIELD_APPROVAL_TOO_LOW',
        defaultMessage: 'Approval is too low. Change approval or lower the deposit amount.',
    },
    TR_APPROVE_OVER_BALANCE: {
        id: 'TR_APPROVE_OVER_BALANCE',
        defaultMessage:
            'You can approve more than your current balance, reuse it later, and revoke it anytime.',
    },
    TR_EARN_YIELD_MODIFY_APPROVAL: {
        id: 'TR_EARN_YIELD_MODIFY_APPROVAL',
        defaultMessage: 'Change approval',
    },
    TR_EARN_YIELD_INCREASE_APPROVAL: {
        id: 'TR_EARN_YIELD_INCREASE_APPROVAL',
        defaultMessage: 'Increase approval limit',
    },
    TR_EARN_YIELD_REVOKE_APPROVAL: {
        id: 'TR_EARN_YIELD_REVOKE_APPROVAL',
        defaultMessage: 'Revoke approval',
    },
    TR_EARN_YIELD_DASHBOARD_DEPOSITED: {
        id: 'TR_EARN_YIELD_DASHBOARD_DEPOSITED',
        defaultMessage: '{amount} {displaySymbol} deposited',
    },
    TR_EARN_YIELD_ERROR_FEE_ESTIMATION: {
        id: 'TR_EARN_YIELD_ERROR_FEE_ESTIMATION',
        defaultMessage:
            "We couldn't estimate the network fee, so the transaction wasn't created. Try again.",
    },
    TR_EARN_YIELD_ERROR_GENERIC: {
        id: 'TR_EARN_YIELD_ERROR_GENERIC',
        defaultMessage: 'Something went wrong. Try again.',
    },
    TR_EARN_YIELD_ERROR_PUSH_FAILED: {
        id: 'TR_EARN_YIELD_ERROR_PUSH_FAILED',
        defaultMessage:
            "The transaction was signed but couldn't be sent to the network. Try again.",
    },
    TR_EARN_YIELD_LOAD_ERROR_TITLE: {
        id: 'TR_EARN_YIELD_LOAD_ERROR_TITLE',
        defaultMessage: 'Unable to load yield opportunities',
    },
    TR_EARN_YIELD_LOAD_ERROR_DESCRIPTION: {
        id: 'TR_EARN_YIELD_LOAD_ERROR_DESCRIPTION',
        defaultMessage:
            'This may be due to a network or connectivity issue. Check your connection and try again.',
    },
    TR_EARN_YIELD_ERROR_TRANSACTION_FAILED: {
        id: 'TR_EARN_YIELD_ERROR_TRANSACTION_FAILED',
        defaultMessage: 'Transaction failed',
    },
    TR_EARN_YIELD_ERROR_CLAIM_REVIEW_MISMATCH: {
        id: 'TR_EARN_YIELD_ERROR_CLAIM_REVIEW_MISMATCH',
        defaultMessage:
            "The rewards to claim didn't match the transaction details, so nothing was signed. Try again.",
    },
    TR_EARN_YIELD_REVIEW_DEPOSIT_TITLE: {
        id: 'TR_EARN_YIELD_REVIEW_DEPOSIT_TITLE',
        defaultMessage: 'Deposit',
    },
    TR_EARN_YIELD_REVIEW_DEPOSIT_DESCRIPTION: {
        id: 'TR_EARN_YIELD_REVIEW_DEPOSIT_DESCRIPTION',
        defaultMessage: 'Review details to deposit to vault.',
    },
    TR_EARN_YIELD_REVIEW_WITHDRAW_TITLE: {
        id: 'TR_EARN_YIELD_REVIEW_WITHDRAW_TITLE',
        defaultMessage: 'Withdraw',
    },
    TR_EARN_YIELD_REVIEW_WITHDRAW_DESCRIPTION: {
        id: 'TR_EARN_YIELD_REVIEW_WITHDRAW_DESCRIPTION',
        defaultMessage: 'Review details to withdraw from vault.',
    },
    TR_EARN_YIELD_REVIEW_REDEEM_TITLE: {
        id: 'TR_EARN_YIELD_REVIEW_REDEEM_TITLE',
        defaultMessage: 'Redeem',
    },
    TR_EARN_YIELD_REVIEW_REDEEM_DESCRIPTION: {
        id: 'TR_EARN_YIELD_REVIEW_REDEEM_DESCRIPTION',
        defaultMessage: 'Review details to redeem from vault.',
    },
    TR_EARN_YIELD_DEPOSIT_TO: {
        id: 'TR_EARN_YIELD_DEPOSIT_TO',
        defaultMessage: 'Deposit to',
    },
    TR_EARN_YIELD_WITHDRAW_FROM: {
        id: 'TR_EARN_YIELD_WITHDRAW_FROM',
        defaultMessage: 'Withdraw from',
    },
    TR_EARN_YIELD_REDEEM_FROM: {
        id: 'TR_EARN_YIELD_REDEEM_FROM',
        defaultMessage: 'Redeem from',
    },
    TR_EARN_YIELD_REVIEW_DEPOSIT_AMOUNT: {
        id: 'TR_EARN_YIELD_REVIEW_DEPOSIT_AMOUNT',
        defaultMessage: 'Deposit amount',
    },
    TR_EARN_YIELD_REVIEW_WITHDRAW_AMOUNT: {
        id: 'TR_EARN_YIELD_REVIEW_WITHDRAW_AMOUNT',
        defaultMessage: 'Withdraw amount',
    },
    TR_EARN_YIELD_REVIEW_REDEEM_AMOUNT: {
        id: 'TR_EARN_YIELD_REVIEW_REDEEM_AMOUNT',
        defaultMessage: 'Redeem amount',
    },
    TR_EARN_YIELD_REVIEW_CLAIM_TITLE: {
        id: 'TR_EARN_YIELD_REVIEW_CLAIM_TITLE',
        defaultMessage: 'Claim rewards from',
    },
    TR_STAKING_MODAL_OUTDATED: {
        id: 'TR_STAKING_MODAL_OUTDATED',
        defaultMessage:
            'Your Cardano is no longer earning rewards. Switch to our partner Everstake to earn up to {apy}% APY. Your ADA and past rewards are safe.',
    },
    TR_STAKING_DIFFERENT_PROVIDER: {
        id: 'TR_STAKING_DIFFERENT_PROVIDER',
        defaultMessage: 'Staked with a different provider',
    },
    TR_STAKING_EXTERNAL_POOL: {
        id: 'TR_STAKING_EXTERNAL_POOL',
        defaultMessage: 'External pool',
    },
    TR_STAKING_REWARDS_REDUCED: {
        id: 'TR_STAKING_REWARDS_REDUCED',
        defaultMessage: 'No rewards',
    },
    TR_STAKING_MODAL_OUTDATED_BUTTON: {
        id: 'TR_STAKING_MODAL_OUTDATED_BUTTON',
        defaultMessage: 'Update provider',
    },
    TR_EARN_DASHBOARD_TABLE_ACCOUNT_BALANCE: {
        id: 'TR_EARN_DASHBOARD_TABLE_ACCOUNT_BALANCE',
        defaultMessage: 'Account & balance',
    },
    TR_EARN_DASHBOARD_TABLE_ACCOUNT_VAULT: {
        id: 'TR_EARN_DASHBOARD_TABLE_ACCOUNT_VAULT',
        defaultMessage: 'Account & vault',
    },
    TR_EARN_DASHBOARD_TABLE_APY: {
        id: 'TR_EARN_DASHBOARD_TABLE_APY',
        defaultMessage: 'APY',
    },
    TR_EARN_DASHBOARD_TABLE_RATE: {
        id: 'TR_EARN_DASHBOARD_TABLE_RATE',
        defaultMessage: 'Rate',
    },
    TR_EARN_DASHBOARD_TABLE_YEARLY_REWARDS: {
        id: 'TR_EARN_DASHBOARD_TABLE_YEARLY_REWARDS',
        defaultMessage: 'Your yearly rewards',
    },
    TR_EARN_DASHBOARD_TABLE_YEARLY_YIELD: {
        id: 'TR_EARN_DASHBOARD_TABLE_YEARLY_YIELD',
        defaultMessage: 'Your yearly yield',
    },
    TR_EARN_DASHBOARD_TABLE_POTENTIAL_REWARDS: {
        id: 'TR_EARN_DASHBOARD_TABLE_POTENTIAL_REWARDS',
        defaultMessage: 'Potential yearly rewards',
    },
    TR_EARN_DASHBOARD_TABLE_POTENTIAL_YIELD: {
        id: 'TR_EARN_DASHBOARD_TABLE_POTENTIAL_YIELD',
        defaultMessage: 'Potential yearly yield',
    },
    TR_EARN_STAKING_DASHBOARD_STAKE_NOW: {
        id: 'TR_EARN_STAKING_DASHBOARD_STAKE_NOW',
        defaultMessage: 'Stake now',
    },
    TR_EARN_STAKING_DASHBOARD_STAKE_MORE: {
        id: 'TR_EARN_STAKING_DASHBOARD_STAKE_MORE',
        defaultMessage: 'Stake more',
    },
    TR_EARN_STAKING_DASHBOARD_CLAIM_FUNDS: {
        id: 'TR_EARN_STAKING_DASHBOARD_CLAIM_FUNDS',
        defaultMessage: 'Claim funds',
    },
    TR_EARN_STAKING_DASHBOARD_ACTIVATE: {
        id: 'TR_EARN_STAKING_DASHBOARD_ACTIVATE',
        defaultMessage: 'Enable {networkName}',
    },
    TR_EARN_STAKING_DASHBOARD_MINIMUM_STAKE: {
        id: 'TR_EARN_STAKING_DASHBOARD_MINIMUM_STAKE',
        defaultMessage: 'Minimum {amount} {displaySymbol} required to stake',
    },
    TR_EARN_STAKING_DASHBOARD_MAXIMUM_STAKE: {
        id: 'TR_EARN_STAKING_DASHBOARD_MAXIMUM_STAKE',
        defaultMessage: 'Maximum staked',
    },
    TR_EARN_STAKING_DASHBOARD_IF_YOU_ADD: {
        id: 'TR_EARN_STAKING_DASHBOARD_IF_YOU_ADD',
        defaultMessage: 'if you add {amount} {displaySymbol}',
    },
    TR_EARN_STAKING_DASHBOARD_STAKED: {
        id: 'TR_EARN_STAKING_DASHBOARD_STAKED',
        defaultMessage: '{amount} {displaySymbol} staked',
    },
    TR_EARN_STAKING_DASHBOARD_OUTDATED_PROVIDER: {
        id: 'TR_EARN_STAKING_DASHBOARD_OUTDATED_PROVIDER',
        defaultMessage: 'Switch to Everstake and earn ~{apy}% APY',
    },
    TR_EARN_STAKING_DASHBOARD_OUTDATED_PROVIDER_NO_APY: {
        id: 'TR_EARN_STAKING_DASHBOARD_OUTDATED_PROVIDER_NO_APY',
        defaultMessage: 'Switch to Everstake to start earning again',
    },
    TR_EARN_TRON_VOTES_LEFT_NOTICE: {
        id: 'TR_EARN_TRON_VOTES_LEFT_NOTICE',
        defaultMessage:
            '{count, plural, one {# vote left} other {# votes left}}. Vote to earn rewards.',
    },
    TR_STAKING_BANNER_DETAIL_TITLE: {
        id: 'TR_STAKING_BANNER_DETAIL_TITLE',
        defaultMessage: 'Earn ~{apy}% APY by staking your {displaySymbol}',
    },
    TR_STAKING_BANNER_DETAIL_TITLE_APR: {
        id: 'TR_STAKING_BANNER_DETAIL_TITLE_APR',
        defaultMessage: 'Earn ~{apr}% APR by staking your {displaySymbol}',
    },
    TR_STAKING_BANNER_DETAIL_TEXT: {
        id: 'TR_STAKING_BANNER_DETAIL_TEXT',
        defaultMessage:
            'Stake your balance and earn ~{potentialRewards} {displaySymbol} yearly at the current APY.',
    },
    TR_STAKING_BANNER_DETAIL_TEXT_APR: {
        id: 'TR_STAKING_BANNER_DETAIL_TEXT_APR',
        defaultMessage:
            'Stake your balance and earn ~{potentialRewards} {displaySymbol} yearly at the current APR.',
    },
    TR_EARN_APY_WITH_EVERSTAKE: {
        id: 'TR_EARN_APY_WITH_EVERSTAKE',
        defaultMessage:
            'Earn ~{apy}% APY with our trusted new staking partner, Everstake. Your initial 2 {networkDisplaySymbol} deposit stays with you—no need to pay it again.',
    },
    TR_STAKING_BANNER_DETAIL_TEXT_EMPTY: {
        id: 'TR_STAKING_BANNER_DETAIL_TEXT_EMPTY',
        defaultMessage: 'Make your {displaySymbol} work for you. Start staking to earn rewards.',
    },
    TR_STAKING_BANNER_DETAIL_EXPLORE_STAKING: {
        id: 'TR_STAKING_BANNER_DETAIL_EXPLORE_STAKING',
        defaultMessage: 'Explore staking',
    },
    TR_STAKING_BANNER_ETH_EARN_TITLE: {
        id: 'TR_STAKING_BANNER_ETH_EARN_TITLE',
        defaultMessage: 'Earn up to {apy}% APY on your {displaySymbol}',
    },
    TR_STAKING_BANNER_ETH_EARN_TITLE_NO_RATE: {
        id: 'TR_STAKING_BANNER_ETH_EARN_TITLE_NO_RATE',
        defaultMessage: 'Earn on your {displaySymbol}: stake it or earn yield',
    },
    TR_STAKING_BANNER_ETH_EARN_TEXT: {
        id: 'TR_STAKING_BANNER_ETH_EARN_TEXT',
        defaultMessage:
            'Stake {displaySymbol} for network rewards, or deposit it in a yield vault for more flexibility.',
    },
    TR_STAKING_BANNER_ETH_EARN_BUTTON: {
        id: 'TR_STAKING_BANNER_ETH_EARN_BUTTON',
        defaultMessage: 'Explore',
    },
    TR_EARN_TOKEN_YIELD_BANNER_TEXT: {
        id: 'TR_EARN_TOKEN_YIELD_BANNER_TEXT',
        defaultMessage: 'Deposit your {displaySymbol} in a yield vault and earn rewards on it.',
    },
    TR_STAKING_CARD_TITLE: {
        id: 'TR_STAKING_CARD_TITLE',
        defaultMessage: 'Earn ~{apy}% APY by staking your {displaySymbol}',
    },
    TR_STAKING_CARD_TITLE_TRON: {
        id: 'TR_STAKING_CARD_TITLE_TRON',
        defaultMessage: 'Earn ~{apr}% APR by staking your {displaySymbol}',
    },
    TR_STAKING_NO_POOL_TITLE: {
        id: 'TR_STAKING_NO_POOL_TITLE',
        defaultMessage: 'Your {displaySymbol} is not earning rewards',
    },
    TR_EARN_UPDATE_PROVIDER: {
        id: 'TR_EARN_UPDATE_PROVIDER',
        defaultMessage: 'Update provider',
    },
    TR_STAKING_REWARDS_REMAIN_INTACT: {
        id: 'TR_STAKING_REWARDS_REMAIN_INTACT',
        defaultMessage: 'Your past rewards remain safe and intact.',
    },
    TR_EARN_REWARDS_NETWORK_FEE_WARNING: {
        id: 'TR_EARN_REWARDS_NETWORK_FEE_WARNING',
        defaultMessage:
            'The network fee currently exceeds your rewards. Consider waiting until your rewards increase before claiming.',
    },
    TR_STAKING_NEW_PROVIDER: {
        id: 'TR_STAKING_NEW_PROVIDER',
        defaultMessage: 'New provider',
    },
    TR_STAKING_KEEP_CURRENT_DELEGATION: {
        id: 'TR_STAKING_KEEP_CURRENT_DELEGATION',
        defaultMessage: 'Keep your current delegation',
    },
    TR_STAKING_DELEGATION_INFO_TEXT: {
        id: 'TR_STAKING_DELEGATION_INFO_TEXT',
        defaultMessage:
            'You can choose to support the Cardano ecosystem by delegating your community voting rights. This has no effect on your staking.',
    },
    TR_STAKING_INVALID_DREP_ID: {
        id: 'TR_STAKING_INVALID_DREP_ID',
        defaultMessage: 'Invalid DRep ID',
    },
    TR_STAKING_DREP_ID_IS_CURRENT_DELEGATE: {
        id: 'TR_STAKING_DREP_ID_IS_CURRENT_DELEGATE',
        defaultMessage: 'This DRep is already your current delegate',
    },
    TR_STAKING_DREP_ID: {
        id: 'TR_STAKING_DREP_ID',
        defaultMessage: 'DRep ID',
    },
    TR_STAKING_DREP_ID_CONVERTED: {
        id: 'TR_STAKING_DREP_ID_CONVERTED',
        defaultMessage: 'Converted to the new DRep ID format',
    },
    TR_STAKING_DREP_ID_LEGACY_FORMAT: {
        id: 'TR_STAKING_DREP_ID_LEGACY_FORMAT',
        defaultMessage: 'DRep ID is in the legacy format',
    },
    TR_STAKING_CONVERT_DREP_ID: {
        id: 'TR_STAKING_CONVERT_DREP_ID',
        defaultMessage: 'Convert to new format',
    },
    TR_STAKING_WHO_VOTES_WITH_YOUR_FUNDS: {
        id: 'TR_STAKING_WHO_VOTES_WITH_YOUR_FUNDS',
        defaultMessage: 'Who votes with your {displaySymbol}?',
    },
    TR_STAKING_VOTING_PREFERENCE_DESCRIPTION: {
        id: 'TR_STAKING_VOTING_PREFERENCE_DESCRIPTION',
        defaultMessage:
            "Cardano asks every staker to set a voting preference. It doesn't move your funds and you can change it anytime.",
    },
    TR_STAKING_VOTE_ABSTAIN: {
        id: 'TR_STAKING_VOTE_ABSTAIN',
        defaultMessage: 'Abstain',
    },
    TR_STAKING_VOTE_ABSTAIN_DESCRIPTION: {
        id: 'TR_STAKING_VOTE_ABSTAIN_DESCRIPTION',
        defaultMessage: "Stay neutral — your voting power won't count for or against proposals.",
    },
    TR_STAKING_VOTE_LET_EVERSTAKE_VOTE: {
        id: 'TR_STAKING_VOTE_LET_EVERSTAKE_VOTE',
        defaultMessage: 'Let Everstake vote for you',
    },
    TR_STAKING_VOTE_LET_EVERSTAKE_VOTE_DESCRIPTION: {
        id: 'TR_STAKING_VOTE_LET_EVERSTAKE_VOTE_DESCRIPTION',
        defaultMessage: 'Your stake pool operator votes on your behalf.',
    },
    TR_STAKING_VOTE_NO_CONFIDENCE: {
        id: 'TR_STAKING_VOTE_NO_CONFIDENCE',
        defaultMessage: 'No confidence',
    },
    TR_STAKING_VOTE_CHOOSE_OWN_DREP: {
        id: 'TR_STAKING_VOTE_CHOOSE_OWN_DREP',
        defaultMessage: 'Choose your own DRep',
    },
    TR_STAKING_VOTE_CHOOSE_OWN_DREP_DESCRIPTION: {
        id: 'TR_STAKING_VOTE_CHOOSE_OWN_DREP_DESCRIPTION',
        defaultMessage: 'Delegate to any registered representative by pasting their DRep ID.',
    },
    TR_STAKING_CHANGE_VOTING_PREFERENCE: {
        id: 'TR_STAKING_CHANGE_VOTING_PREFERENCE',
        defaultMessage: 'Change voting preference',
    },
    TR_STAKING_CURRENT_PREFERENCE: {
        id: 'TR_STAKING_CURRENT_PREFERENCE',
        defaultMessage: 'Current preference',
    },
    TR_STAKING_NEW_PREFERENCE: {
        id: 'TR_STAKING_NEW_PREFERENCE',
        defaultMessage: 'New preference',
    },
    TR_STAKING_NEW_PREFERENCE_DESCRIPTION: {
        id: 'TR_STAKING_NEW_PREFERENCE_DESCRIPTION',
        defaultMessage:
            "Pick who votes with your {displaySymbol} in Cardano governance. It doesn't move your funds and has no effect on your staking rewards.",
    },
    TR_STAKING_CARD_TEXT_FUNDS_STAY: {
        id: 'TR_STAKING_CARD_TEXT_FUNDS_STAY',
        defaultMessage:
            'Stake your full balance and earn ~{potentialRewards} {displaySymbol} yearly at the current APY. Your {displaySymbol} stay in your account, ready to use anytime—while helping secure the network.',
    },
    TR_STAKING_CARD_TEXT_EMPTY: {
        id: 'TR_STAKING_CARD_TEXT_EMPTY',
        defaultMessage:
            "Stake your full balance and start earning rewards. Temporarily locking your {displaySymbol} earns you rewards while boosting the network's security.",
    },
    TR_STAKING_CARD_TEXT_EMPTY_FUNDS_STAY: {
        id: 'TR_STAKING_CARD_TEXT_EMPTY_FUNDS_STAY',
        defaultMessage:
            'Stake your full balance and start earning rewards. Your {displaySymbol} stay in your account, ready to use anytime—while helping to secure the network.',
    },
    TR_STAKING_CARD_TEXT_TRON: {
        id: 'TR_STAKING_CARD_TEXT_TRON',
        defaultMessage:
            'Freeze your TRX to earn staking rewards and get resources that reduce transaction fees.',
    },
    TR_STAKING_CARD_START_STAKING: {
        id: 'TR_STAKING_CARD_START_STAKING',
        defaultMessage: 'Start staking',
    },
    TR_STAKING_CARD_GET_RESOURCES_TITLE: {
        id: 'TR_STAKING_CARD_GET_RESOURCES_TITLE',
        defaultMessage: 'Get resources',
    },
    TR_STAKING_CARD_GET_RESOURCES_TEXT: {
        id: 'TR_STAKING_CARD_GET_RESOURCES_TEXT',
        defaultMessage: 'Get additional energy or bandwidth for your transactions.',
    },
    TR_STAKING_CARD_FREEZE_AND_VOTE_TITLE: {
        id: 'TR_STAKING_CARD_FREEZE_AND_VOTE_TITLE',
        defaultMessage: 'Freeze and vote',
    },
    TR_STAKING_CARD_FREEZE_AND_VOTE_TEXT: {
        id: 'TR_STAKING_CARD_FREEZE_AND_VOTE_TEXT',
        defaultMessage: 'Freeze your funds and vote for representatives to start earning rewards.',
    },
    TR_STAKING_CARD_UNSTAKE_ANYTIME_TITLE: {
        id: 'TR_STAKING_CARD_UNSTAKE_ANYTIME_TITLE',
        defaultMessage: 'Unstake anytime',
    },
    TR_STAKING_CARD_UNSTAKE_ANYTIME_TEXT: {
        id: 'TR_STAKING_CARD_UNSTAKE_ANYTIME_TEXT',
        defaultMessage: 'You can unstake anytime and withdraw your funds after 14 days.',
    },
    TR_STAKING_CARD_KEEP_EARNING_TITLE: {
        id: 'TR_STAKING_CARD_KEEP_EARNING_TITLE',
        defaultMessage: 'Keep earning',
    },
    TR_STAKING_CARD_KEEP_EARNING_TEXT: {
        id: 'TR_STAKING_CARD_KEEP_EARNING_TEXT',
        defaultMessage: '<t>APY</t> is your yearly compounded return on your staked funds.',
    },
    TR_STAKING_CARD_KEEP_EARNING_CARDANO_TEXT: {
        id: 'TR_STAKING_CARD_KEEP_EARNING_CARDANO_TEXT',
        defaultMessage:
            '<t>APY</t> is your yearly compounded return on your staked funds (excluding the initial 2 {networkDisplaySymbol} deposit).',
    },
    TR_STAKING_CARD_LOCK_IN_TITLE: {
        id: 'TR_STAKING_CARD_LOCK_IN_TITLE',
        defaultMessage: 'Lock in with flexibility',
    },
    TR_STAKING_CARD_LOCK_IN_TEXT: {
        id: 'TR_STAKING_CARD_LOCK_IN_TEXT',
        defaultMessage: 'Staking locks in your funds, but you can unstake them anytime.',
    },
    TR_STAKING_CARD_RESTAKE_TITLE: {
        id: 'TR_STAKING_CARD_RESTAKE_TITLE',
        defaultMessage: 'Automatic compounding',
    },
    TR_STAKING_CARD_RESTAKE_TEXT: {
        id: 'TR_STAKING_CARD_RESTAKE_TEXT',
        defaultMessage: 'Your rewards are automatically restaked, so you earn compound interest.',
    },
    TR_STAKE_REWARDS_BADGE: {
        id: 'TR_STAKE_REWARDS_BADGE',
        defaultMessage: 'Epoch number {count}',
    },
    TR_EARN_REWARDS_ARE_EMPTY: {
        id: 'TR_EARN_REWARDS_ARE_EMPTY',
        defaultMessage: 'No rewards',
    },
    TR_EARN_REWARDS_FAILED_TO_LOAD: {
        id: 'TR_EARN_REWARDS_FAILED_TO_LOAD',
        defaultMessage: 'Failed to load rewards history',
    },
    TR_EARN_REWARDS_FAILED_TO_LOAD_DESCRIPTION: {
        id: 'TR_EARN_REWARDS_FAILED_TO_LOAD_DESCRIPTION',
        defaultMessage: 'Your rewards are safe on-chain. Try loading the history again.',
    },
    TR_STAKE_WAIT_TO_CHECK_REWARDS: {
        id: 'TR_STAKE_WAIT_TO_CHECK_REWARDS',
        defaultMessage:
            'Your rewards will appear within {count, plural, one {# day} other {# days}}.',
    },
    TR_STAKE_USE_ANYTIME: {
        id: 'TR_STAKE_USE_ANYTIME',
        defaultMessage: 'Use anytime',
    },
    TR_STAKE_SEND_SWAP_SPEND_ANYTIME: {
        id: 'TR_STAKE_SEND_SWAP_SPEND_ANYTIME',
        defaultMessage: 'Send, swap, or spend your {symbol} whenever you want—even while staking.',
    },
    TR_EARN_YOUR_FUNDS_STAY_ACCESSIBLE: {
        id: 'TR_EARN_YOUR_FUNDS_STAY_ACCESSIBLE',
        defaultMessage: 'Your {networkDisplaySymbol} stays accessible to you at all times.',
    },
    TR_EARN_STAKE_ALL_YOUR_FUNDS_IS_STAKED: {
        id: 'TR_EARN_STAKE_ALL_YOUR_FUNDS_IS_STAKED',
        defaultMessage:
            'All your available {networkDisplaySymbol} is staked. Any new {networkDisplaySymbol} you receive is automatically staked after two epochs.',
    },
    TR_EARN_RETURNABLE_DEPOSIT_IS_REQUIRED: {
        id: 'TR_EARN_RETURNABLE_DEPOSIT_IS_REQUIRED',
        defaultMessage:
            'A returnable deposit of 2 {networkDisplaySymbol} is required to register your staking key.',
    },
    TR_EARN_ENTER_ACTIVATION_PERIOD: {
        id: 'TR_EARN_ENTER_ACTIVATION_PERIOD',
        defaultMessage: 'Staking activation',
    },
    TR_EARN_KEEP_EARNING_REWARDS_WITH_CURRENT_PROVIDER: {
        id: 'TR_EARN_KEEP_EARNING_REWARDS_WITH_CURRENT_PROVIDER',
        defaultMessage: 'Keep earning rewards with your current provider.',
    },
    TR_EARN_INSTANTLY: {
        id: 'TR_EARN_INSTANTLY',
        defaultMessage: 'Instantly',
    },
    TR_EARN_RECEIVE_DEPOSIT_IN_ACCOUNT: {
        id: 'TR_EARN_RECEIVE_DEPOSIT_IN_ACCOUNT',
        defaultMessage: 'Deposit refunded and rewards paid to account',
    },
    TR_EARN_YOUR_DEPOSIT_IS_RETURNED: {
        id: 'TR_EARN_YOUR_DEPOSIT_IS_RETURNED',
        defaultMessage: 'Your deposit of 2 {networkDisplaySymbol} is returned',
    },
    TR_EARN_TIME_TO_START_EARNING: {
        id: 'TR_EARN_TIME_TO_START_EARNING',
        defaultMessage: 'Time it takes before you start earning rewards',
    },
    TR_EARN_START_EARNING_FROM_NEW_PROVIDER: {
        id: 'TR_EARN_START_EARNING_FROM_NEW_PROVIDER',
        defaultMessage: 'Start earning rewards from your new provider',
    },
    TR_EARN_APY_APPROX: {
        id: 'TR_EARN_APY_APPROX',
        defaultMessage: '~{apyPercent}% APY',
    },
    TR_EARN_APR_APPROX: {
        id: 'TR_EARN_APR_APPROX',
        defaultMessage: '~{aprPercent}% APR',
    },
    TR_EARN_NOT_AVAILABLE: {
        id: 'TR_EARN_NOT_AVAILABLE',
        defaultMessage: 'Not available',
    },
    TR_EARN_N_A: {
        id: 'TR_EARN_N_A',
        defaultMessage: 'N/A',
    },
    TR_EARN_APY_N_A: {
        id: 'TR_EARN_APY_N_A',
        defaultMessage: 'N/A',
    },
    TR_EARN_APY_NOT_AVAILABLE: {
        id: 'TR_EARN_APY_NOT_AVAILABLE',
        defaultMessage: 'N/A APY',
    },
    TR_EARN_APR_NOT_AVAILABLE: {
        id: 'TR_EARN_APR_NOT_AVAILABLE',
        defaultMessage: 'N/A APR',
    },
    TR_EARN_APY_REQUIRED: {
        id: 'TR_EARN_APY_REQUIRED',
        defaultMessage: 'A rate is needed for an estimate',
    },
    TR_STAKE_APY_DESC: {
        id: 'TR_STAKE_APY_DESC',
        defaultMessage: '*Annual Percentage Yield',
    },
    TR_EARN_STAKING_IN_A_NUTSHELL: {
        id: 'TR_EARN_STAKING_IN_A_NUTSHELL',
        defaultMessage: 'How staking works',
    },
    TR_EARN_TRON_STAKING_IN_A_NUTSHELL: {
        id: 'TR_EARN_TRON_STAKING_IN_A_NUTSHELL',
        defaultMessage: 'How staking works',
    },
    TR_EARN_TRON_NUTSHELL_RESOURCES: {
        id: 'TR_EARN_TRON_NUTSHELL_RESOURCES',
        defaultMessage: 'Get additional energy or bandwidth for your transactions.',
    },
    TR_EARN_TRON_NUTSHELL_FREEZE_VOTE: {
        id: 'TR_EARN_TRON_NUTSHELL_FREEZE_VOTE',
        defaultMessage: 'Freeze {displaySymbol} and vote to start earning rewards.',
    },
    TR_EARN_TRON_NUTSHELL_UNSTAKE: {
        id: 'TR_EARN_TRON_NUTSHELL_UNSTAKE',
        defaultMessage: 'Unstake anytime. You can withdraw your funds after 14 days.',
    },
    TR_EARN_TRON_FREEZE_TRANSACTION: {
        id: 'TR_EARN_TRON_FREEZE_TRANSACTION',
        defaultMessage: 'Freeze {displaySymbol} transaction',
    },
    TR_EARN_TRON_FREEZE: {
        id: 'TR_EARN_TRON_FREEZE',
        defaultMessage: 'Freeze',
    },
    TR_EARN_TRON_VOTE_TRANSACTION: {
        id: 'TR_EARN_TRON_VOTE_TRANSACTION',
        defaultMessage: 'Vote transaction',
    },
    TR_EARN_TRON_VOTE: {
        id: 'TR_EARN_TRON_VOTE',
        defaultMessage: 'Vote',
    },
    TR_TRON_VOTES: {
        id: 'TR_TRON_VOTES',
        defaultMessage: 'Votes',
    },
    TR_EARN_TRON_EARN_REWARDS: {
        id: 'TR_EARN_TRON_EARN_REWARDS',
        defaultMessage: 'Voting rewards',
    },
    TR_EARN_TRON_REWARDS_CLAIMED_MANUALLY: {
        id: 'TR_EARN_TRON_REWARDS_CLAIMED_MANUALLY',
        defaultMessage: 'Rewards are claimed manually and can be staked again.',
    },
    TR_EARN_TRON_RESOURCE_TO_EARN: {
        id: 'TR_EARN_TRON_RESOURCE_TO_EARN',
        defaultMessage: 'Resource to earn',
    },
    TR_EARN_TRON_RESOURCE_TO_EARN_TOOLTIP: {
        id: 'TR_EARN_TRON_RESOURCE_TO_EARN_TOOLTIP',
        defaultMessage:
            'Bandwidth is used for all transactions. Smart contract actions also require Energy. If resources run out, TRX is burned as a fee. Both refill automatically (~24 hours).',
    },
    TR_EARN_TRON_BANDWIDTH: {
        id: 'TR_EARN_TRON_BANDWIDTH',
        defaultMessage: '{count, plural, =0 {Bandwidth} one {+# bandwidth} other {+# bandwidth}}',
    },
    TR_EARN_TRON_ENERGY: {
        id: 'TR_EARN_TRON_ENERGY',
        defaultMessage: '{count, plural, =0 {Energy} one {+# energy} other {+# energy}}',
    },
    TR_EARN_TRON_STAKE_TITLE: {
        id: 'TR_EARN_TRON_STAKE_TITLE',
        defaultMessage: 'Stake',
    },
    TR_EARN_TRON_STAKE_COMPLETE: {
        id: 'TR_EARN_TRON_STAKE_COMPLETE',
        defaultMessage: 'Staking complete',
    },
    TR_EARN_TRON_STAKE_COMPLETE_DESCRIPTION: {
        id: 'TR_EARN_TRON_STAKE_COMPLETE_DESCRIPTION',
        defaultMessage: 'Your {displaySymbol} is now staked and earning rewards.',
    },
    TR_EARN_TRON_APR_LABEL: {
        id: 'TR_EARN_TRON_APR_LABEL',
        defaultMessage: 'APR',
    },
    TR_EARN_TRON_EARNED_RESOURCE: {
        id: 'TR_EARN_TRON_EARNED_RESOURCE',
        defaultMessage: 'Earned resource',
    },
    TR_EARN_TRON_SUPPLIED: {
        id: 'TR_EARN_TRON_SUPPLIED',
        defaultMessage: 'Staked',
    },
    TR_EARN_TRON_VOTE_COMPLETE: {
        id: 'TR_EARN_TRON_VOTE_COMPLETE',
        defaultMessage: 'Vote complete',
    },
    TR_EARN_TRON_VOTE_COMPLETE_DESCRIPTION: {
        id: 'TR_EARN_TRON_VOTE_COMPLETE_DESCRIPTION',
        defaultMessage: 'Your voting allocation was updated',
    },
    TR_EARN_TRON_CHANGE_REPRESENTATIVE: {
        id: 'TR_EARN_TRON_CHANGE_REPRESENTATIVE',
        defaultMessage: 'Change representative',
    },
    TR_EARN_TRON_FREEZE_STEP_TITLE: {
        id: 'TR_EARN_TRON_FREEZE_STEP_TITLE',
        defaultMessage: 'Freeze your {displaySymbol}',
    },
    TR_EARN_TRON_VOTE_STEP_TITLE: {
        id: 'TR_EARN_TRON_VOTE_STEP_TITLE',
        defaultMessage: 'Vote for representative',
    },
    TR_EARN_TRON_SUBMIT_ERROR: {
        id: 'TR_EARN_TRON_SUBMIT_ERROR',
        defaultMessage: 'Transaction failed. Please try again.',
    },
    TR_EARN_TRON_PENDING_FREEZE: {
        id: 'TR_EARN_TRON_PENDING_FREEZE',
        defaultMessage: 'Confirming freeze…',
    },
    TR_EARN_TRON_PENDING_VOTE: {
        id: 'TR_EARN_TRON_PENDING_VOTE',
        defaultMessage: 'Confirming vote…',
    },
    TR_EARN_TRON_PENDING_UNSTAKE: {
        id: 'TR_EARN_TRON_PENDING_UNSTAKE',
        defaultMessage: 'Confirming unstake…',
    },
    TR_EARN_TRON_PENDING_WITHDRAW: {
        id: 'TR_EARN_TRON_PENDING_WITHDRAW',
        defaultMessage: 'Confirming withdrawal…',
    },
    TR_EARN_TRON_WITHDRAW_TITLE: {
        id: 'TR_EARN_TRON_WITHDRAW_TITLE',
        defaultMessage: 'Withdraw',
    },
    TR_EARN_TRON_RESERVE_LEFT_FOR_VOTING: {
        id: 'TR_EARN_TRON_RESERVE_LEFT_FOR_VOTING',
        defaultMessage:
            "We've left {amount} {networkDisplaySymbol} in your account so you can pay voting fees.",
    },
    TR_EARN_TRON_RESERVE_RECOMMENDED_FOR_VOTING: {
        id: 'TR_EARN_TRON_RESERVE_RECOMMENDED_FOR_VOTING',
        defaultMessage:
            'We recommend leaving {amount} {networkDisplaySymbol} so you can pay voting fees.',
    },
    TR_EARN_TRON_WITHDRAW_COMPLETE: {
        id: 'TR_EARN_TRON_WITHDRAW_COMPLETE',
        defaultMessage: 'Withdrawal complete',
    },
    TR_EARN_TRON_WITHDRAW_DESCRIPTION: {
        id: 'TR_EARN_TRON_WITHDRAW_DESCRIPTION',
        defaultMessage: 'The withdrawn amount was added to your balance.',
    },
    TR_EARN_TRON_WITHDRAWN: {
        id: 'TR_EARN_TRON_WITHDRAWN',
        defaultMessage: 'Withdrawn',
    },
    TR_EARN_TRON_PENDING_CLAIM: {
        id: 'TR_EARN_TRON_PENDING_CLAIM',
        defaultMessage: 'Confirming claim…',
    },
    TR_EARN_TRON_CLAIM_TITLE: {
        id: 'TR_EARN_TRON_CLAIM_TITLE',
        defaultMessage: 'Claim rewards',
    },
    TR_EARN_TRON_CLAIM_CONFIRM: {
        id: 'TR_EARN_TRON_CLAIM_CONFIRM',
        defaultMessage: 'Claim voting rewards?',
    },
    TR_EARN_TRON_CLAIM_WITHDRAW: {
        id: 'TR_EARN_TRON_CLAIM_WITHDRAW',
        defaultMessage: 'Claim unfrozen balance?',
    },
    TR_EARN_TRON_CLAIM_COMPLETE: {
        id: 'TR_EARN_TRON_CLAIM_COMPLETE',
        defaultMessage: 'Rewards claimed',
    },
    TR_EARN_TRON_CLAIM_DESCRIPTION: {
        id: 'TR_EARN_TRON_CLAIM_DESCRIPTION',
        defaultMessage: 'The claimed amount was added to your balance.',
    },
    TR_EARN_TRON_CLAIMED: {
        id: 'TR_EARN_TRON_CLAIMED',
        defaultMessage: 'Claimed',
    },
    TR_EARN_TRON_UNSTAKE_TITLE: {
        id: 'TR_EARN_TRON_UNSTAKE_TITLE',
        defaultMessage: 'Unstake',
    },
    TR_EARN_TRON_UNSTAKE_DESCRIPTION: {
        id: 'TR_EARN_TRON_UNSTAKE_DESCRIPTION',
        defaultMessage: 'You can withdraw your {displaySymbol} in 14 days.',
    },
    TR_EARN_TRON_UNSTAKE_COMPLETE: {
        id: 'TR_EARN_TRON_UNSTAKE_COMPLETE',
        defaultMessage: 'Unstaking complete',
    },
    TR_EARN_TRON_UNSTAKED: {
        id: 'TR_EARN_TRON_UNSTAKED',
        defaultMessage: 'Unstaked',
    },
    TR_EARN_TRON_RESOURCE_TO_UNSTAKE: {
        id: 'TR_EARN_TRON_RESOURCE_TO_UNSTAKE',
        defaultMessage: 'Resource to unstake',
    },
    TR_EARN_TRON_STAKED: {
        id: 'TR_EARN_TRON_STAKED',
        defaultMessage: 'Staked',
    },
    TR_EARN_TRON_ASSIGNED_VOTES_LABEL: {
        id: 'TR_EARN_TRON_ASSIGNED_VOTES_LABEL',
        defaultMessage: 'Assigned votes',
    },
    TR_EARN_TRON_VOTES_LEFT_BADGE: {
        id: 'TR_EARN_TRON_VOTES_LEFT_BADGE',
        defaultMessage: '{count, plural, one {# vote left} other {# votes left}}',
    },
    TR_EARN_READY_TO_WITHDRAW: {
        id: 'TR_EARN_READY_TO_WITHDRAW',
        defaultMessage: 'Ready to withdraw',
    },
    TR_EARN_TRON_NO_VOTES_BADGE: {
        id: 'TR_EARN_TRON_NO_VOTES_BADGE',
        defaultMessage: 'Assign votes to earn rewards',
    },
    TR_EARN_TRON_APR_ON_ASSIGNED_VOTES_BADGE: {
        id: 'TR_EARN_TRON_APR_ON_ASSIGNED_VOTES_BADGE',
        defaultMessage: '{apr}% APR on assigned votes',
    },
    TR_EARN_TRON_VOTE_ALLOCATION: {
        id: 'TR_EARN_TRON_VOTE_ALLOCATION',
        defaultMessage: 'Vote allocation',
    },
    TR_EARN_TRON_CHANGE_VOTES: {
        id: 'TR_EARN_TRON_CHANGE_VOTES',
        defaultMessage: 'Change votes',
    },
    TR_EARN_TRON_REPRESENTATIVE: {
        id: 'TR_EARN_TRON_REPRESENTATIVE',
        defaultMessage: 'Representative',
    },
    TR_EARN_TRON_ASSIGN_VOTES_BANNER: {
        id: 'TR_EARN_TRON_ASSIGN_VOTES_BANNER',
        defaultMessage: 'Assign all votes to earn more rewards.',
    },
    TR_EARN_TRON_NO_VOTES: {
        id: 'TR_EARN_TRON_NO_VOTES',
        defaultMessage: 'You haven’t voted for any representatives yet.',
    },
    TR_EARN_TRON_SELECT_REPRESENTATIVES: {
        id: 'TR_EARN_TRON_SELECT_REPRESENTATIVES',
        defaultMessage: 'Select representatives',
    },
    TR_EARN_TRON_SELECT_REPRESENTATIVES_DESCRIPTION: {
        id: 'TR_EARN_TRON_SELECT_REPRESENTATIVES_DESCRIPTION',
        defaultMessage: 'You can vote for one or multiple representatives.',
    },
    TR_EARN_TRON_CHANGE_REPRESENTATIVES: {
        id: 'TR_EARN_TRON_CHANGE_REPRESENTATIVES',
        defaultMessage: 'Change representatives',
    },
    TR_EARN_TRON_ADD_REPRESENTATIVE: {
        id: 'TR_EARN_TRON_ADD_REPRESENTATIVE',
        defaultMessage: 'Add representative',
    },
    TR_EARN_TRON_REMAINING_VOTES_OF_TOTAL: {
        id: 'TR_EARN_TRON_REMAINING_VOTES_OF_TOTAL',
        defaultMessage: '{remaining} / {total} votes left',
    },
    TR_EARN_TRON_REMAINING_VOTES_LABEL: {
        id: 'TR_EARN_TRON_REMAINING_VOTES_LABEL',
        defaultMessage: 'Votes left',
    },
    TR_EARN_TRON_REASSIGN_VOTES: {
        id: 'TR_EARN_TRON_REASSIGN_VOTES',
        defaultMessage: 'Reassign your votes',
    },
    TR_EARN_TRON_REASSIGN_VOTES_DESCRIPTION: {
        id: 'TR_EARN_TRON_REASSIGN_VOTES_DESCRIPTION',
        defaultMessage: 'Remove votes from one representative to assign them to another.',
    },
    TR_EARN_TRON_APR_TOOLTIP: {
        id: 'TR_EARN_TRON_APR_TOOLTIP',
        defaultMessage: 'Estimated annual return from rewards.',
    },
    TR_EARN_TRON_REPRESENTATIVE_ALREADY_SELECTED: {
        id: 'TR_EARN_TRON_REPRESENTATIVE_ALREADY_SELECTED',
        defaultMessage: 'This representative is already selected.',
    },
    TR_EARN_TRON_VOTES_EXCEED_TOTAL: {
        id: 'TR_EARN_TRON_VOTES_EXCEED_TOTAL',
        defaultMessage: 'You can assign at most {total} votes.',
    },
    TR_EARN_TRON_INVALID_VOTE_COUNT: {
        id: 'TR_EARN_TRON_INVALID_VOTE_COUNT',
        defaultMessage: 'Enter a whole number of votes.',
    },
    TR_EARN_TRON_ASSIGN_AT_LEAST_ONE_VOTE: {
        id: 'TR_EARN_TRON_ASSIGN_AT_LEAST_ONE_VOTE',
        defaultMessage: 'Assign at least one vote to continue.',
    },
    TR_EARN_TRON_UNSTAKING_TITLE: {
        id: 'TR_EARN_TRON_UNSTAKING_TITLE',
        defaultMessage: 'Unstaking',
    },
    TR_EARN_UNSTAKING_READY_IN: {
        id: 'TR_EARN_UNSTAKING_READY_IN',
        defaultMessage: 'In {value}',
    },
    TR_EARN_TRON_VOTING_REWARDS: {
        id: 'TR_EARN_TRON_VOTING_REWARDS',
        defaultMessage: 'Voting rewards',
    },
    TR_EARN_TRON_CLAIM_COOLDOWN: {
        id: 'TR_EARN_TRON_CLAIM_COOLDOWN',
        defaultMessage: 'Rewards can be claimed again in {value}.',
    },
    TR_EARN_TRON_MY_ENERGY: {
        id: 'TR_EARN_TRON_MY_ENERGY',
        defaultMessage: 'My energy',
    },
    TR_EARN_TRON_MY_BANDWIDTH: {
        id: 'TR_EARN_TRON_MY_BANDWIDTH',
        defaultMessage: 'My bandwidth',
    },
    TR_EARN_TRON_RESOURCE_FROM_STAKING: {
        id: 'TR_EARN_TRON_RESOURCE_FROM_STAKING',
        defaultMessage: 'From staking',
    },
    TR_EARN_TRON_RESOURCE_FREE: {
        id: 'TR_EARN_TRON_RESOURCE_FREE',
        defaultMessage: 'Free',
    },
    TR_EARN_TRON_RESOURCE_DELEGATED_TO_OTHERS: {
        id: 'TR_EARN_TRON_RESOURCE_DELEGATED_TO_OTHERS',
        defaultMessage: 'Delegated to others',
    },
    TR_EARN_TRON_FREE_BANDWIDTH_TOOLTIP: {
        id: 'TR_EARN_TRON_FREE_BANDWIDTH_TOOLTIP',
        defaultMessage:
            'Each account includes free bandwidth. For any transaction, you can use either free or earned bandwidth, not both.',
    },
    TR_EARN_TRON_TOTAL_ENERGY: {
        id: 'TR_EARN_TRON_TOTAL_ENERGY',
        defaultMessage: 'Total energy',
    },
    TR_EARN_TRON_TOTAL_BANDWIDTH: {
        id: 'TR_EARN_TRON_TOTAL_BANDWIDTH',
        defaultMessage: 'Total bandwidth',
    },
    TR_EARN_TRON_AVAILABLE_NOW: {
        id: 'TR_EARN_TRON_AVAILABLE_NOW',
        defaultMessage: 'Available now',
    },
    TR_EARN_TRON_ENERGY_BALANCE_NOTE: {
        id: 'TR_EARN_TRON_ENERGY_BALANCE_NOTE',
        defaultMessage: 'Energy balances may change with network activity and reward rates.',
    },
    TR_EARN_TRON_BANDWIDTH_BALANCE_NOTE: {
        id: 'TR_EARN_TRON_BANDWIDTH_BALANCE_NOTE',
        defaultMessage: 'Bandwidth balances may change with network activity and reward rates.',
    },
    TR_EARN_TRON_RESOURCES: {
        id: 'TR_EARN_TRON_RESOURCES',
        defaultMessage: 'Resources',
    },
    TR_EARN_TRON_GET_MORE: {
        id: 'TR_EARN_TRON_GET_MORE',
        defaultMessage: 'Get more',
    },
    TR_EARN_TRON_RESOURCE_REDUCTION: {
        id: 'TR_EARN_TRON_RESOURCE_REDUCTION',
        defaultMessage: 'Resource reduction',
    },
    TR_EARN_TRON_UNSTAKE_AMOUNT_EXCEEDS_STAKED: {
        id: 'TR_EARN_TRON_UNSTAKE_AMOUNT_EXCEEDS_STAKED',
        defaultMessage: 'Amount exceeds your staked balance.',
    },
    TR_EARN_TRON_BANDWIDTH_REDUCTION: {
        id: 'TR_EARN_TRON_BANDWIDTH_REDUCTION',
        defaultMessage: '{count, plural, =0 {} one {-# bandwidth} other {-# bandwidth}}',
    },
    TR_EARN_TRON_ENERGY_REDUCTION: {
        id: 'TR_EARN_TRON_ENERGY_REDUCTION',
        defaultMessage: '{count, plural, =0 {} one {-# energy} other {-# energy}}',
    },
    TR_EARN_TRON_ENTER_REPRESENTATIVE_ADDRESS: {
        id: 'TR_EARN_TRON_ENTER_REPRESENTATIVE_ADDRESS',
        defaultMessage: 'Enter representative address',
    },
    TR_EARN_DEFI_YIELD_IN_A_NUTSHELL: {
        id: 'TR_EARN_DEFI_YIELD_IN_A_NUTSHELL',
        defaultMessage: 'How DeFi Yield works',
    },
    TR_EARN_YIELD_NUTSHELL_DEPOSITED_AMOUNT: {
        id: 'TR_EARN_YIELD_NUTSHELL_DEPOSITED_AMOUNT',
        defaultMessage:
            'The deposited amount of {supplySymbol} is always available. Withdrawal is instant.',
    },
    TR_EARN_YIELD_NUTSHELL_COMPOUND_INTEREST: {
        id: 'TR_EARN_YIELD_NUTSHELL_COMPOUND_INTEREST',
        defaultMessage: 'Your deposited {supplySymbol} earns yield that compounds over time.',
    },
    TR_EARN_YIELD_NUTSHELL_VAULT_TOKENS: {
        id: 'TR_EARN_YIELD_NUTSHELL_VAULT_TOKENS',
        defaultMessage:
            'When you deposit {supplySymbol}, you receive {vaultSymbol} representing your vault position.',
    },
    TR_EARN_YIELD_NUTSHELL_CLAIM_REWARDS: {
        id: 'TR_EARN_YIELD_NUTSHELL_CLAIM_REWARDS',
        defaultMessage:
            "You'll also earn bonus rewards in {rewardsSymbol}. They may only be offered for a limited time, but once earned, you can claim them in the Earn tab.",
    },
    TR_EARN_WETH_NUTSHELL_WRAP: {
        id: 'TR_EARN_WETH_NUTSHELL_WRAP',
        defaultMessage:
            'This vault accepts {nativeSymbol} as a wrapped token called {wrappedSymbol}. You can wrap your {nativeSymbol} during the deposit.',
    },
    TR_EARN_YIELD_APPROVE_SPENDING_TRANSACTION: {
        id: 'TR_EARN_YIELD_APPROVE_SPENDING_TRANSACTION',
        defaultMessage: 'Approve spending transaction',
    },
    TR_EARN_YIELD_APPROVE_TOKEN_BUTTON: {
        id: 'TR_EARN_YIELD_APPROVE_TOKEN_BUTTON',
        defaultMessage: 'Approve {tokenSymbol}',
    },
    TR_EARN_SIGN_DEPOSIT_TRANSACTION: {
        id: 'TR_EARN_SIGN_DEPOSIT_TRANSACTION',
        defaultMessage: 'Sign deposit transaction',
    },
    TR_EARN_YIELD_DEPOSIT_INTO_VAULT_SUB: {
        id: 'TR_EARN_YIELD_DEPOSIT_INTO_VAULT_SUB',
        defaultMessage: 'Deposits your {supplySymbol} into the vault',
    },
    TR_EARN_YIELD_RECEIVE_VAULT_TOKENS: {
        id: 'TR_EARN_YIELD_RECEIVE_VAULT_TOKENS',
        defaultMessage: 'Receive {vaultSymbol}',
    },
    TR_EARN_YIELD_WITHDRAW_USES_VAULT_TOKENS_SUB: {
        id: 'TR_EARN_YIELD_WITHDRAW_USES_VAULT_TOKENS_SUB',
        defaultMessage: 'Redeems your vault shares for {supplySymbol}',
    },
    TR_EARN_YIELD_CLAIM_AVAILABLE_IN_EARN_SUB: {
        id: 'TR_EARN_YIELD_CLAIM_AVAILABLE_IN_EARN_SUB',
        defaultMessage: 'Available in Earn tab',
    },
    TR_EARN_YIELD_RECEIVE_REWARDS_IN_ACCOUNT: {
        id: 'TR_EARN_YIELD_RECEIVE_REWARDS_IN_ACCOUNT',
        defaultMessage: 'Receive {rewardsSymbols} in account',
    },
    TR_EARN_YIELD_EARN_REWARDS_EACH_BLOCK: {
        id: 'TR_EARN_YIELD_EARN_REWARDS_EACH_BLOCK',
        defaultMessage:
            'Your {vaultSymbol} amount stays the same, but its value grows with every block',
    },
    TR_EARN_YIELD_RECEIVE_IN_ACCOUNT: {
        id: 'TR_EARN_YIELD_RECEIVE_IN_ACCOUNT',
        defaultMessage: 'Receive {supplySymbol} in account',
    },
    TR_EARN_STAKING_PROCESS: {
        id: 'TR_EARN_STAKING_PROCESS',
        defaultMessage: 'Stake',
    },
    TR_EARN_DEPOSITING_PROCESS: {
        id: 'TR_EARN_DEPOSITING_PROCESS',
        defaultMessage: 'Deposit',
    },
    TR_EARN_CLAIMING_PROCESS: {
        id: 'TR_EARN_CLAIMING_PROCESS',
        defaultMessage: 'Claim rewards',
    },
    TR_EARN_DEPOSIT_TOKEN: {
        id: 'TR_EARN_DEPOSIT_TOKEN',
        defaultMessage: 'Deposit {symbol}',
    },
    TR_EARN_DEPOSIT_RECEIPT_TOKENS_INFO: {
        id: 'TR_EARN_DEPOSIT_RECEIPT_TOKENS_INFO',
        defaultMessage:
            "Your tokens are transferred to the {providerName} protocol smart contracts. You receive receipt tokens representing your proportional claim on the vault's assets.",
    },
    TR_EARN_DEPOSIT_FULL_CONTROL_INFO: {
        id: 'TR_EARN_DEPOSIT_FULL_CONTROL_INFO',
        defaultMessage:
            'You keep full control—your Trezor always remains the signer. Withdraw anytime, subject to vault liquidity.',
    },
    TR_EARN_DEPOSIT_PROTOCOL_RISKS_INFO: {
        id: 'TR_EARN_DEPOSIT_PROTOCOL_RISKS_INFO',
        defaultMessage:
            'Smart contract, oracle, and curator risks apply. Yield is variable and not guaranteed.',
    },
    TR_EARN_CONSENT_PROTOCOL_TERMS_AND_DISCLAIMER: {
        id: 'TR_EARN_CONSENT_PROTOCOL_TERMS_AND_DISCLAIMER',
        defaultMessage:
            "By using the {providerName} protocol in this app, you agree to Trezor's <tos>Terms of Use</tos> and acknowledge <disclaimer>{providerName}'s Disclaimer</disclaimer>.",
    },
    TR_EARN_PROVIDER_UPDATE: {
        id: 'TR_EARN_PROVIDER_UPDATE',
        defaultMessage: 'Provider update',
    },
    TR_EARN_UNSTAKING_PROCESS: {
        id: 'TR_EARN_UNSTAKING_PROCESS',
        defaultMessage: 'Unstake',
    },
    TR_EARN_WITHDRAWING_PROCESS: {
        id: 'TR_EARN_WITHDRAWING_PROCESS',
        defaultMessage: 'Withdraw',
    },
    TR_EARN_SIGN_STAKING_TRANSACTION: {
        id: 'TR_EARN_SIGN_STAKING_TRANSACTION',
        defaultMessage: 'Sign staking transaction',
    },
    TR_EARN_ENTER_THE_STAKING_POOL: {
        id: 'TR_EARN_ENTER_THE_STAKING_POOL',
        defaultMessage: 'Staking activation',
    },
    TR_EARN_HOW_IT_WORKS: {
        id: 'TR_EARN_HOW_IT_WORKS',
        defaultMessage: 'How it works',
    },
    TR_EARN_STAKE_WAIT_FOR_ACTIVATION: {
        id: 'TR_EARN_STAKE_WAIT_FOR_ACTIVATION',
        defaultMessage: 'Time it takes to stake your {networkDisplaySymbol}',
    },
    TR_EARN_WARM_UP_PERIOD: {
        id: 'TR_EARN_WARM_UP_PERIOD',
        defaultMessage: 'Staking activation',
    },
    TR_EARN_REWARDS_EVERY: {
        id: 'TR_EARN_REWARDS_EVERY',
        defaultMessage: 'Receive rewards every ~{days, plural, one {# day} other {# days}}',
    },
    TR_EARN_REWARDS_EVERY_WITHOUT_DAYS: {
        id: 'TR_EARN_REWARDS_EVERY_WITHOUT_DAYS',
        defaultMessage: 'Receive rewards regularly',
    },
    TR_EARN_COOL_DOWN_PERIOD: {
        id: 'TR_EARN_COOL_DOWN_PERIOD',
        defaultMessage: 'Staking deactivation',
    },
    TR_EARN_STAKING_WAIT_FOR_DEACTIVATION: {
        id: 'TR_EARN_STAKING_WAIT_FOR_DEACTIVATION',
        defaultMessage: 'Time it takes to unstake your {networkDisplaySymbol}',
    },
    TR_EARN_REWARDS_WEEKLY: {
        id: 'TR_EARN_REWARDS_WEEKLY',
        defaultMessage: 'Receive weekly rewards',
    },
    TR_EARN_SIGN_UNSTAKING_TRANSACTION: {
        id: 'TR_EARN_SIGN_UNSTAKING_TRANSACTION',
        defaultMessage: 'Sign unstaking transaction',
    },
    TR_EARN_SIGN_WITHDRAWAL_TRANSACTION: {
        id: 'TR_EARN_SIGN_WITHDRAWAL_TRANSACTION',
        defaultMessage: 'Sign withdrawal transaction',
    },
    TR_EARN_SIGN_CLAIM_REWARDS_TRANSACTION: {
        id: 'TR_EARN_SIGN_CLAIM_REWARDS_TRANSACTION',
        defaultMessage: 'Sign claim transaction',
    },
    TR_EARN_LEAVE_STAKING_POOL: {
        id: 'TR_EARN_LEAVE_STAKING_POOL',
        defaultMessage: 'Staking deactivation',
    },
    TR_EARN_CLAIM_UNSTAKED: {
        id: 'TR_EARN_CLAIM_UNSTAKED',
        defaultMessage: 'Claim unstaked {networkDisplaySymbol}',
    },
    TR_EARN_RECEIVE_IN_ACCOUNT: {
        id: 'TR_EARN_RECEIVE_IN_ACCOUNT',
        defaultMessage: 'Receive {networkDisplaySymbol} in account',
    },
    TR_EARN_STAKED_AMOUNT_LOCKED: {
        id: 'TR_EARN_STAKED_AMOUNT_LOCKED',
        defaultMessage:
            "The staked amount of {networkDisplaySymbol} is locked and can't be swapped or sent.",
    },
    TR_EARN_ETH_UNSTAKING_TAKES: {
        id: 'TR_EARN_ETH_UNSTAKING_TAKES',
        defaultMessage:
            'Unstaking currently takes approximately {count, plural, one {# day} other {# days}}. Once completed, just claim your funds and use them freely.',
    },
    TR_EARN_ETH_UNSTAKING_TAKES_WITHOUT_DAYS: {
        id: 'TR_EARN_ETH_UNSTAKING_TAKES_WITHOUT_DAYS',
        defaultMessage:
            'Unstaking usually takes a few days. Once completed, claim your funds and use them freely.',
    },
    TR_EARN_SOL_UNSTAKING_TAKES: {
        id: 'TR_EARN_SOL_UNSTAKING_TAKES',
        defaultMessage:
            'Unstaking takes approximately {count, plural, one {# day} other {# days}}. Once completed, just claim your funds and use them freely.',
        description: 'In comparison with ETH, it always takes 1 epoch',
    },
    TR_EARN_SOL_UNSTAKING_TAKES_WITHOUT_DAYS: {
        id: 'TR_EARN_SOL_UNSTAKING_TAKES_WITHOUT_DAYS',
        defaultMessage:
            'Unstaking usually takes a few days. Once completed, claim your funds and use them freely.',
    },
    TR_EARN_STAKE_REWARDS: {
        id: 'TR_EARN_STAKE_REWARDS',
        defaultMessage:
            'Rewards are automatically restaked, so your {networkDisplaySymbol} grows faster through compounding.',
    },
    TR_STAKE_AVAILABLE: {
        id: 'TR_STAKE_AVAILABLE',
        defaultMessage: 'Available',
    },
    TR_EVM_MAX_FEE_DESC: {
        id: 'TR_EVM_MAX_FEE_DESC',
        defaultMessage:
            "The maximum fee you're willing to pay network validators to process your transaction. A higher fee may speed up confirmation times, though you'll only pay what's needed if the actual fee is lower.",
    },
    TR_SOL_FEE_DESC: {
        id: 'TR_SOL_FEE_DESC',
        defaultMessage:
            "Network fees are payments made to validators for processing transactions. Paying a higher fee can speed up confirmation times. {br}Rent is a charge for storing data on the blockchain. The cost is based on the size of the account's storage.",
    },
    TR_XRP_FEE_DESC: {
        id: 'TR_XRP_FEE_DESC',
        defaultMessage:
            "The fee you're willing to pay to process the transaction. XRP fees are burned (permanently destroyed), not paid to validators. A higher fee may speed up processing during network congestion.",
    },
    TR_STELLAR_FEE_DESC: {
        id: 'TR_STELLAR_FEE_DESC',
        defaultMessage:
            "The maximum fee you're willing to pay for the transaction. You'll only pay what's necessary—typically the minimum fee during light network traffic. Higher fees help prioritize your transaction during network congestion.",
    },
    TR_TRON_FEE_DESC: {
        id: 'TR_TRON_FEE_DESC',
        defaultMessage: 'The fee charged by the Tron network to process your transaction.',
    },
    TR_TRON_FEE_ACTIVATION_DESC: {
        id: 'TR_TRON_FEE_ACTIVATION_DESC',
        defaultMessage:
            'The fee charged by the Tron network to process your transaction. This also covers a 1 {networkDisplaySymbol} charge to activate an unused receiving address.',
    },
    TR_TRON_MAX_FEE_DESC: {
        id: 'TR_TRON_MAX_FEE_DESC',
        defaultMessage:
            "The maximum fee you're willing to pay the Tron network for energy. You'll only pay what the transaction actually uses.",
    },
    TR_STELLAR_LIMIT_HISTORY_TITLE: {
        id: 'TR_STELLAR_LIMIT_HISTORY_TITLE',
        defaultMessage: 'Transaction history is limited to 12 months',
    },
    TR_STELLAR_LIMIT_HISTORY_DESCRIPTION: {
        id: 'TR_STELLAR_LIMIT_HISTORY_DESCRIPTION',
        defaultMessage:
            'Only transactions from the past 12 months are available in this view. To explore older activity, use the blockchain explorer.',
    },
    TR_STELLAR_TRUSTLINE_ADDED: {
        id: 'TR_STELLAR_TRUSTLINE_ADDED',
        defaultMessage: 'Established trustline to {assetCode}',
    },
    TR_STELLAR_TRUSTLINE_REMOVED: {
        id: 'TR_STELLAR_TRUSTLINE_REMOVED',
        defaultMessage: 'Removed trustline to {assetCode}',
    },
    TR_STELLAR_TX_ACCOUNT_MERGE: {
        id: 'TR_STELLAR_TX_ACCOUNT_MERGE',
        defaultMessage: 'Merged account',
    },
    TR_STELLAR_TX_CLAIMABLE_BALANCE_CLAIMED: {
        id: 'TR_STELLAR_TX_CLAIMABLE_BALANCE_CLAIMED',
        defaultMessage: 'Claimed balance',
    },
    TR_STELLAR_TX_CLAIMABLE_BALANCE_OFFERED: {
        id: 'TR_STELLAR_TX_CLAIMABLE_BALANCE_OFFERED',
        defaultMessage: 'Balance offered to claim',
    },
    TR_STELLAR_TX_CLAIMABLE_BALANCE_CREATED: {
        id: 'TR_STELLAR_TX_CLAIMABLE_BALANCE_CREATED',
        defaultMessage: 'Offered balance to claim',
    },
    TR_STELLAR_TX_DATA_ENTRY: {
        id: 'TR_STELLAR_TX_DATA_ENTRY',
        defaultMessage: 'Updated account data',
    },
    TR_STELLAR_TX_FOOTPRINT: {
        id: 'TR_STELLAR_TX_FOOTPRINT',
        defaultMessage: 'Extended contract data rent',
    },
    TR_STELLAR_TX_LIQUIDITY_POOL: {
        id: 'TR_STELLAR_TX_LIQUIDITY_POOL',
        defaultMessage: 'Liquidity pool operation',
    },
    TR_STELLAR_TX_OFFER: {
        id: 'TR_STELLAR_TX_OFFER',
        defaultMessage: 'Managed an offer',
    },
    TR_STELLAR_TX_TRUSTLINE_UPDATED: {
        id: 'TR_STELLAR_TX_TRUSTLINE_UPDATED',
        defaultMessage: 'Updated trustline',
    },
    TR_STELLAR_TX_SEQUENCE_BUMPED: {
        id: 'TR_STELLAR_TX_SEQUENCE_BUMPED',
        defaultMessage: 'Bumped account sequence',
    },
    TR_STELLAR_TX_SET_OPTIONS: {
        id: 'TR_STELLAR_TX_SET_OPTIONS',
        defaultMessage: 'Changed account settings',
    },
    TR_STELLAR_TX_SPONSORSHIP: {
        id: 'TR_STELLAR_TX_SPONSORSHIP',
        defaultMessage: 'Changed reserve sponsorship',
    },
    TR_STELLAR_TX_TRUSTLINE_FLAGS: {
        id: 'TR_STELLAR_TX_TRUSTLINE_FLAGS',
        defaultMessage: 'Changed trustline authorization',
    },
    TR_TRANSACTION_FEE_DESC: {
        id: 'TR_TRANSACTION_FEE_DESC',
        defaultMessage:
            "The fee you're willing to pay network miners to process the transaction. A higher fee may speed up confirmation times.",
    },
    TR_STAKE_LEFT_AMOUNT_FOR_WITHDRAWAL: {
        id: 'TR_STAKE_LEFT_AMOUNT_FOR_WITHDRAWAL',
        defaultMessage:
            "We've left {amount} {networkDisplaySymbol} in your account so you can pay future network fees.",
    },
    TR_STAKE_LEFT_SMALL_AMOUNT_FOR_WITHDRAWAL: {
        id: 'TR_STAKE_LEFT_SMALL_AMOUNT_FOR_WITHDRAWAL',
        defaultMessage:
            "We've left a small amount of {networkDisplaySymbol} in your account so you can pay future network fees.",
    },
    TR_STAKE_RECOMMENDED_AMOUNT_FOR_WITHDRAWALS: {
        id: 'TR_STAKE_RECOMMENDED_AMOUNT_FOR_WITHDRAWALS',
        defaultMessage:
            'We recommend leaving {amount} {networkDisplaySymbol} so you can pay future network fees.',
    },
    TR_STAKE_CONFIRM_ENTRY_PERIOD: {
        id: 'TR_STAKE_CONFIRM_ENTRY_PERIOD',
        defaultMessage: 'Confirm activation period',
    },
    TR_STAKE_CONFIRM_AND_STAKE: {
        id: 'TR_STAKE_CONFIRM_AND_STAKE',
        defaultMessage: 'Confirm & stake',
    },
    TR_STAKE_ENTERING_POOL_MAY_TAKE: {
        id: 'TR_STAKE_ENTERING_POOL_MAY_TAKE',
        defaultMessage:
            'Due to network rules, staking activation may take up to {count, plural, one {# day} other {# days}}.',
    },
    TR_STAKE_ACTIVATION_COULD_TAKE: {
        id: 'TR_STAKE_ACTIVATION_COULD_TAKE',
        defaultMessage:
            'Due to network rules, it takes up to {count, plural, one {# day} other {# days}} to stake your {networkDisplaySymbol}.',
    },
    TR_STAKE_ENTERING_POOL_MAY_TAKE_WITHOUT_DAYS: {
        id: 'TR_STAKE_ENTERING_POOL_MAY_TAKE_WITHOUT_DAYS',
        defaultMessage: 'Due to network rules, staking activation may take a few days.',
    },
    TR_STAKE_ACTIVATION_COULD_TAKE_WITHOUT_DAYS: {
        id: 'TR_STAKE_ACTIVATION_COULD_TAKE_WITHOUT_DAYS',
        defaultMessage:
            'Due to network rules, staking your {networkDisplaySymbol} takes a few days.',
    },
    TR_STAKE_ETH_WILL_BE_BLOCKED: {
        id: 'TR_STAKE_ETH_WILL_BE_BLOCKED',
        defaultMessage:
            "Your {networkDisplaySymbol} will be blocked during this period, and you can't cancel the process.",
    },
    TR_STAKE_ACKNOWLEDGE_ENTRY_PERIOD: {
        id: 'TR_STAKE_ACKNOWLEDGE_ENTRY_PERIOD',
        defaultMessage: 'I acknowledge and accept the staking activation period.',
    },
    TR_WRAP_NATIVE_TOKEN: {
        id: 'TR_WRAP_NATIVE_TOKEN',
        defaultMessage: 'Wrap',
    },
    TR_STAKE_STAKE: {
        id: 'TR_STAKE_STAKE',
        defaultMessage: 'Stake',
    },
    TR_STAKE_STAKED: {
        id: 'TR_STAKE_STAKED',
        defaultMessage: 'Staked',
    },
    TR_STAKE_FULL_BALANCE: {
        id: 'TR_STAKE_FULL_BALANCE',
        defaultMessage: 'Full balance',
    },
    TR_STAKE_UNSTAKE: {
        id: 'TR_STAKE_UNSTAKE',
        defaultMessage: 'Unstake',
    },
    TR_STAKE_CLAIM: {
        id: 'TR_STAKE_CLAIM',
        defaultMessage: 'Claim',
    },
    TR_EARN_STAKE_TOKEN: {
        id: 'TR_EARN_STAKE_TOKEN',
        defaultMessage: 'Stake {symbol}',
    },
    TR_STAKE_UNSTAKE_TOKEN: {
        id: 'TR_STAKE_UNSTAKE_TOKEN',
        defaultMessage: 'Unstake {symbol}',
    },
    TR_STAKE_CLAIM_TOKEN: {
        id: 'TR_STAKE_CLAIM_TOKEN',
        defaultMessage: 'Claim {symbol}',
    },
    TR_STAKE_APY_ABBR: {
        id: 'TR_STAKE_APY_ABBR',
        defaultMessage: 'APY',
    },
    TR_STAKE_WEEKLY: {
        id: 'TR_STAKE_WEEKLY',
        defaultMessage: 'Weekly',
    },
    TR_STAKE_MONTHLY: {
        id: 'TR_STAKE_MONTHLY',
        defaultMessage: 'Monthly',
    },
    TR_STAKE_YEARLY: {
        id: 'TR_STAKE_YEARLY',
        defaultMessage: 'Yearly',
    },
    TR_STAKE_DAYS: {
        id: 'TR_STAKE_DAYS',
        defaultMessage: '{count, plural, one {# day} other {# days}}',
    },
    TR_EARN_APPROXIMATE_DAYS: {
        id: 'TR_EARN_APPROXIMATE_DAYS',
        defaultMessage: '~{count, plural, one {# day} other {# days}}',
    },
    TR_EARN_APPROXIMATE_DAYS_RANGE: {
        id: 'TR_EARN_APPROXIMATE_DAYS_RANGE',
        defaultMessage: '~{minDays}–{maxDays} days',
    },
    TR_STAKE_CARDANO_UNSTAKE_NEEDS_BALANCE: {
        id: 'TR_STAKE_CARDANO_UNSTAKE_NEEDS_BALANCE',
        defaultMessage:
            'You need a small amount of ADA to cover the network fee. Unstaking returns your 2 ADA deposit.',
    },
    TR_EARN_CLAIM_REWARDS: {
        id: 'TR_EARN_CLAIM_REWARDS',
        defaultMessage: 'Claim rewards',
    },
    TR_STAKE_CHANGE_DELEGATE: {
        id: 'TR_STAKE_CHANGE_DELEGATE',
        defaultMessage: 'Change delegate',
    },
    TR_STAKE_DREP_DELEGATION_REQUIRED: {
        id: 'TR_STAKE_DREP_DELEGATION_REQUIRED',
        defaultMessage: 'To claim rewards or unstake, first delegate your voting rights.',
    },
    TR_STAKE_CHANGE_YOUR_DELEGATE: {
        id: 'TR_STAKE_CHANGE_YOUR_DELEGATE',
        defaultMessage: 'Change your stake delegate?',
    },
    TR_STAKE_CHANGE_DELEGATE_DISABLED_TOOLTIP: {
        id: 'TR_STAKE_CHANGE_DELEGATE_DISABLED_TOOLTIP',
        defaultMessage: "You can't select your current delegate. Select another.",
    },
    TR_STAKE_PROVIDER_UNKNOWN: {
        id: 'TR_STAKE_PROVIDER_UNKNOWN',
        defaultMessage: 'Unknown provider',
    },
    TR_STAKE_NONE: {
        id: 'TR_STAKE_NONE',
        defaultMessage: 'None',
    },
    TR_STAKE_REWARDS: {
        id: 'TR_STAKE_REWARDS',
        defaultMessage: 'Rewards',
    },
    TR_STAKING_TRANSACTIONS: {
        id: 'TR_STAKING_TRANSACTIONS',
        defaultMessage: 'Staking transactions',
    },
    TR_EARN_STAKING_DETAIL_SOLANA_HISTORY_REWARDS: {
        id: 'TR_EARN_STAKING_DETAIL_SOLANA_HISTORY_REWARDS',
        defaultMessage: 'Rewards',
    },
    TR_EARN_STAKING_DETAIL_SOLANA_HISTORY_TRANSACTIONS: {
        id: 'TR_EARN_STAKING_DETAIL_SOLANA_HISTORY_TRANSACTIONS',
        defaultMessage: 'Transactions',
    },
    TR_TX_CONFIRMED: {
        id: 'TR_TX_CONFIRMED',
        defaultMessage: 'Transaction confirmed',
    },
    TR_TX_CONFIRMING: {
        id: 'TR_TX_CONFIRMING',
        defaultMessage: 'Confirming transaction',
    },
    ZERO_BALANCE_TOKENS: {
        id: 'ZERO_BALANCE_TOKENS',
        defaultMessage: 'Zero-balance tokens',
    },
    EMPTY_NFT_COLLECTIONS: {
        id: 'EMPTY_NFT_COLLECTIONS',
        defaultMessage: 'Empty collections',
    },
    TR_STAKE_CLAIM_AFTER_UNSTAKING: {
        id: 'TR_STAKE_CLAIM_AFTER_UNSTAKING',
        defaultMessage: 'Once the deactivation period is over, you can claim your funds.',
    },
    TR_STAKE_UNSTAKE_WITH_REWARDS: {
        id: 'TR_STAKE_UNSTAKE_WITH_REWARDS',
        defaultMessage: 'Rewards are automatically claimed when you unstake.',
    },
    TR_STAKE_UNSTAKING_APPROXIMATE: {
        id: 'TR_STAKE_UNSTAKING_APPROXIMATE',
        defaultMessage: 'Instantly available',
    },
    TR_STAKE_UNSTAKING_APPROXIMATE_DESCRIPTION: {
        id: 'TR_STAKE_UNSTAKING_APPROXIMATE_DESCRIPTION',
        defaultMessage:
            'The liquidity of the staking pool can allow for instant unstake of some funds. The remaining funds will follow the unstaking period.',
    },
    TR_UP_TO_DAYS: {
        id: 'TR_UP_TO_DAYS',
        defaultMessage: '~{count, plural, one {# day} other {# days}}',
    },
    TR_STAKE_NO_REWARDS: {
        id: 'TR_STAKE_NO_REWARDS',
        defaultMessage: 'No rewards available',
    },
    TR_STAKE_CLAIM_PENDING: {
        id: 'TR_STAKE_CLAIM_PENDING',
        defaultMessage: 'Claim pending',
    },
    TR_STAKE_CLAIM_TRANSACTION_PENDING: {
        id: 'TR_STAKE_CLAIM_TRANSACTION_PENDING',
        defaultMessage: 'Transaction pending',
        description: 'Tooltip of a claim button disabled until a pending transaction confirms',
    },
    TR_STAKE_CLAIMED_AMOUNT_TRANSFERRED: {
        id: 'TR_STAKE_CLAIMED_AMOUNT_TRANSFERRED',
        defaultMessage: 'The claimed amount will be transferred to your account.',
    },
    TR_STAKE_CLAIM_REWARDS_DESCRIPTION: {
        id: 'TR_STAKE_CLAIM_REWARDS_DESCRIPTION',
        defaultMessage: "Rewards aren't included in your balance yet. Claim them to use them.",
    },
    TR_STAKE_MIN_AMOUNT_TOOLTIP: {
        id: 'TR_STAKE_MIN_AMOUNT_TOOLTIP',
        defaultMessage: 'Minimum amount to stake is {amount} {networkDisplaySymbol}',
    },
    TOAST_TX_STAKE_PENDING: {
        id: 'TOAST_TX_STAKE_PENDING',
        defaultMessage: 'Your staking transaction is pending',
    },
    TOAST_TX_STAKE_SPED_UP: {
        id: 'TOAST_TX_STAKE_SPED_UP',
        defaultMessage: 'Your staking transaction has been sped up',
    },
    TOAST_TX_STAKE_CONFIRMED: {
        id: 'TOAST_TX_STAKE_CONFIRMED',
        defaultMessage: 'Your staking transaction has been processed on the blockchain',
    },
    TOAST_TX_UNSTAKE_PENDING: {
        id: 'TOAST_TX_UNSTAKE_PENDING',
        defaultMessage: 'Your unstaking transaction is pending',
    },
    TOAST_TX_UNSTAKE_SPED_UP: {
        id: 'TOAST_TX_UNSTAKE_SPED_UP',
        defaultMessage: 'Your unstaking transaction has been sped up',
    },
    TOAST_TX_UNSTAKE_CONFIRMED: {
        id: 'TOAST_TX_UNSTAKE_CONFIRMED',
        defaultMessage: 'Your unstaking transaction has been processed on the blockchain',
    },
    TOAST_TX_CLAIM_PENDING: {
        id: 'TOAST_TX_CLAIM_PENDING',
        defaultMessage: 'Your claim is pending',
    },
    TOAST_TX_CLAIM_SPED_UP: {
        id: 'TOAST_TX_CLAIM_SPED_UP',
        defaultMessage: 'Your claim has been sped up',
    },
    TOAST_TX_CLAIM_CONFIRMED: {
        id: 'TOAST_TX_CLAIM_CONFIRMED',
        defaultMessage: 'Your claim has been processed on the blockchain',
    },
    TOAST_TX_WITHDRAW_PENDING: {
        id: 'TOAST_TX_WITHDRAW_PENDING',
        defaultMessage: 'Your withdrawal is pending',
    },
    TOAST_TX_WITHDRAW_SPED_UP: {
        id: 'TOAST_TX_WITHDRAW_SPED_UP',
        defaultMessage: 'Your withdrawal has been sped up',
    },
    TOAST_TX_WITHDRAW_CONFIRMED: {
        id: 'TOAST_TX_WITHDRAW_CONFIRMED',
        defaultMessage: 'Your withdrawal has been processed on the blockchain',
    },
    TOAST_TX_VOTE_PENDING: {
        id: 'TOAST_TX_VOTE_PENDING',
        defaultMessage: 'Your vote is pending',
    },
    TOAST_TX_VOTE_SPED_UP: {
        id: 'TOAST_TX_VOTE_SPED_UP',
        defaultMessage: 'Your vote has been sped up',
    },
    TOAST_TX_VOTE_CONFIRMED: {
        id: 'TOAST_TX_VOTE_CONFIRMED',
        defaultMessage: 'Your vote has been processed on the blockchain',
    },
    TOAST_TX_DEPOSIT_PENDING: {
        id: 'TOAST_TX_DEPOSIT_PENDING',
        defaultMessage: 'Your deposit is pending',
    },
    TOAST_TX_DEPOSIT_SPED_UP: {
        id: 'TOAST_TX_DEPOSIT_SPED_UP',
        defaultMessage: 'Your deposit has been sped up',
    },
    TOAST_TX_DEPOSIT_CONFIRMED: {
        id: 'TOAST_TX_DEPOSIT_CONFIRMED',
        defaultMessage: 'Your deposit has been processed on the blockchain',
    },
    TOAST_ESTIMATED_FEE_ERROR: {
        id: 'TOAST_ESTIMATED_FEE_ERROR',
        defaultMessage: 'Network fee estimate unavailable. Using backup value instead.',
    },
    TR_STAKE_UNSTAKING: {
        id: 'TR_STAKE_UNSTAKING',
        defaultMessage: 'Unstaking',
    },
    TR_STAKE_CAN_CLAIM_WARNING: {
        id: 'TR_STAKE_CAN_CLAIM_WARNING',
        defaultMessage:
            'You currently have {amount} {symbol} from unstaking ready to claim. {br}Claim it now, or wait until your new unstake is processed and claim everything at once.',
    },
    TR_STAKE_CAN_UNSTAKE_FROM_ACCOUNTS: {
        id: 'TR_STAKE_CAN_UNSTAKE_FROM_ACCOUNTS',
        defaultMessage:
            'Unstaking is limited to {limit} accounts per transaction. You can unstake up to {amount} {symbol}. Repeat to unstake more.',
    },
    TR_STAKE_SOL_INVALID_UNSTAKE_AMOUNT: {
        id: 'TR_STAKE_SOL_INVALID_UNSTAKE_AMOUNT',
        defaultMessage:
            "Due to recent Solana blockchain changes, this amount can't be unstaked. Try {higher} {symbol}{higherFiat}, or {lower} {symbol}{lowerFiat}.",
    },
    TR_STAKE_SOL_INVALID_UNSTAKE_AMOUNT_HIGHER_ONLY: {
        id: 'TR_STAKE_SOL_INVALID_UNSTAKE_AMOUNT_HIGHER_ONLY',
        defaultMessage:
            "Due to recent Solana blockchain changes, this amount can't be unstaked. Try {higher} {symbol}{higherFiat}.",
    },
    TR_STAKE_FIND_OUT_MORE: {
        id: 'TR_STAKE_FIND_OUT_MORE',
        defaultMessage: 'Find out more',
    },
    TR_STAKE_CAN_CLAIM_FROM_ACCOUNTS: {
        id: 'TR_STAKE_CAN_CLAIM_FROM_ACCOUNTS',
        defaultMessage:
            'Due to transaction size limits, you can claim from up to {limit} accounts per transaction. This transaction claims up to {amount} {symbol}. Repeat to claim the rest.',
    },
    TR_STAKE_PROVIDED_BY: {
        id: 'TR_STAKE_PROVIDED_BY',
        defaultMessage: 'Powered by',
    },
    TR_EARN_STAKING_OPERATED_BY_PROVIDERS: {
        id: 'TR_EARN_STAKING_OPERATED_BY_PROVIDERS',
        defaultMessage: 'Staking is operated by independent providers',
    },
    TR_EARN_YOUR_STAKED_FUNDS_MAINTAINED: {
        id: 'TR_EARN_YOUR_STAKED_FUNDS_MAINTAINED',
        defaultMessage: 'Staking infrastructure is maintained by {providerName}.',
    },
    TR_EARN_STAKE_EVERSTAKE_MANAGES: {
        id: 'TR_EARN_STAKE_EVERSTAKE_MANAGES',
        defaultMessage:
            'Your private keys stay on your Trezor device. Only you can initiate staking and unstaking, and Everstake never has access to your private keys.',
    },
    TR_EARN_STAKE_TREZOR_NO_LIABILITY: {
        id: 'TR_EARN_STAKE_TREZOR_NO_LIABILITY',
        defaultMessage:
            "Staked {networkDisplaySymbol} is held in Everstake's smart contracts and is subject to smart contract and operational risks that are not covered by your Trezor device's security protections.",
    },
    TR_EARN_BY_STAKING_YOU_CAN_EARN_REWARDS: {
        id: 'TR_EARN_BY_STAKING_YOU_CAN_EARN_REWARDS',
        defaultMessage:
            "Stake your {networkDisplaySymbol} to receive rewards and help enhance the network's security and stability.",
    },
    TR_EARN_SECURELY_DELEGATE_TO_EVERSTAKE: {
        id: 'TR_EARN_SECURELY_DELEGATE_TO_EVERSTAKE',
        defaultMessage:
            'With Trezor Suite, easily and securely delegate your {symbol} voting rights to the Everstake validator node. Earn rewards, rely on a trusted validator, and retain full ownership of your assets.',
    },
    TR_EARN_CARDANO_STAKE_STAYS_IN_WALLET: {
        id: 'TR_EARN_CARDANO_STAKE_STAYS_IN_WALLET',
        defaultMessage:
            'Your {symbol} stays in your wallet under your control. You can switch pools or stop staking at any time. Your voting preference defaults to Abstain. You can choose Abstain, your own DRep, or let Everstake vote for you at any time.',
    },
    TR_EARN_CARDANO_UPDATE_ABSTAIN: {
        id: 'TR_EARN_CARDANO_UPDATE_ABSTAIN',
        defaultMessage:
            'Your {symbol} stays in your wallet under your control. You can switch pools or stop staking at any time. Switching pools will set your voting preference to Abstain. You can choose Abstain, your own DRep, or let Everstake vote for you at any time.',
    },
    TR_EARN_CARDANO_UPDATE_KEEP_CURRENT_VOTE: {
        id: 'TR_EARN_CARDANO_UPDATE_KEEP_CURRENT_VOTE',
        defaultMessage:
            'Your {symbol} stays in your wallet under your control. You can switch pools or stop staking at any time. Switching pools will keep your current voting preference. You can choose Abstain, your own DRep, or let Everstake vote for you at any time.',
    },
    TR_EARN_CONSENT_TO_STAKING_WITH_PROVIDER: {
        id: 'TR_EARN_CONSENT_TO_STAKING_WITH_PROVIDER',
        defaultMessage: 'I acknowledge and consent to stake with {providerName}.',
    },
    TR_TX_SEND_FAILED: {
        id: 'TR_TX_SEND_FAILED',
        defaultMessage: 'Send transaction failed',
    },
    TR_TX_EXPIRED_MODAL_TITLE: {
        id: 'TR_TX_EXPIRED_MODAL_TITLE',
        defaultMessage: 'Transaction confirmation expired',
    },
    TR_TX_EXPIRED_MODAL_DESCRIPTION: {
        id: 'TR_TX_EXPIRED_MODAL_DESCRIPTION',
        defaultMessage: 'Your funds are safe. Try again to continue.',
    },
    TR_TX_CONFIRMATION_TIMER: {
        id: 'TR_TX_CONFIRMATION_TIMER',
        defaultMessage: '{value} left',
    },
    TR_TX_CONFIRMATION_TIMER_SHORT: {
        id: 'TR_TX_CONFIRMATION_TIMER_SHORT',
        defaultMessage: '<strong>{value}</strong> left to confirm',
    },
    TR_SOLANA_TX_CONFIRMATION_TIMER_DESCRIPTION: {
        id: 'TR_SOLANA_TX_CONFIRMATION_TIMER_DESCRIPTION',
        defaultMessage:
            'Due to Solana network limits, you have less than a minute to confirm and send your transaction before it expires.',
    },
    TR_SOLANA_LIMIT_HISTORY_TITLE: {
        id: 'TR_SOLANA_LIMIT_HISTORY_TITLE',
        defaultMessage: 'Only the most recent 100 transactions per token are shown',
    },
    TR_SOLANA_LIMIT_HISTORY_DESCRIPTION: {
        id: 'TR_SOLANA_LIMIT_HISTORY_DESCRIPTION',
        defaultMessage: 'For the full history, view on the blockchain explorer.',
    },
    TR_SOLANA_MEMO_TOOLTIP: {
        id: 'TR_SOLANA_MEMO_TOOLTIP',
        defaultMessage: 'Add a memo to the transaction.',
    },
    TR_GOT_IT_BUTTON: {
        id: 'TR_GOT_IT_BUTTON',
        defaultMessage: 'Got it',
    },
    TR_SWITCH_DEVICE_EJECT_CONFIRMATION_TITLE: {
        id: 'TR_SWITCH_DEVICE_EJECT_CONFIRMATION_TITLE',
        defaultMessage: 'Eject this wallet?',
    },
    TR_SWITCH_DEVICE_EJECT_CONFIRMATION_DESCRIPTION: {
        id: 'TR_SWITCH_DEVICE_EJECT_CONFIRMATION_DESCRIPTION',
        defaultMessage:
            "Your assets and transactions won't be visible until you reconnect your Trezor.",
    },
    TR_SWITCH_DEVICE_EJECT_CONFIRMATION_PRIMARY_BUTTON: {
        id: 'TR_SWITCH_DEVICE_EJECT_CONFIRMATION_PRIMARY_BUTTON',
        defaultMessage: 'Eject',
    },
    TR_SWITCH_DEVICE_EJECT_CONFIRMATION_CANCEL_BUTTON: {
        id: 'TR_SWITCH_DEVICE_EJECT_CONFIRMATION_CANCEL_BUTTON',
        defaultMessage: 'Cancel',
    },
    TR_SWITCH_DEVICE_EJECT_TOOLTIP: {
        id: 'TR_SWITCH_DEVICE_EJECT_TOOLTIP',
        defaultMessage: 'Eject wallet',
    },
    TR_DO_NOT_SHOW_AGAIN: {
        id: 'TR_DO_NOT_SHOW_AGAIN',
        defaultMessage: "Don't show again",
    },
    TR_URL_IN_TOKEN: {
        id: 'TR_URL_IN_TOKEN',
        defaultMessage: "Never visit URLs in token names or symbols; they're usually scams.",
    },
    TR_UNKNOWN_TOKEN: {
        id: 'TR_UNKNOWN_TOKEN',
        defaultMessage: 'Unknown token',
    },
    TR_PASSPHRASE_WALLET_CONFIRMATION_STEP1_TITLE: {
        id: 'TR_PASSPHRASE_WALLET_CONFIRMATION_STEP1_TITLE',
        defaultMessage: 'This Passphrase wallet is empty',
    },
    TR_PASSPHRASE_WALLET_CONFIRMATION_STEP1_TITLE_ERROR: {
        id: 'TR_PASSPHRASE_WALLET_CONFIRMATION_STEP1_TITLE_ERROR',
        defaultMessage: "Passphrase wallet couldn't be loaded",
    },
    TR_PASSPHRASE_WALLET_CONFIRMATION_STEP1_OPEN_UNUSED_WALLET_DESCRIPTION: {
        id: 'TR_PASSPHRASE_WALLET_CONFIRMATION_STEP1_OPEN_UNUSED_WALLET_DESCRIPTION',
        defaultMessage:
            "This Passphrase wallet is empty and hasn't been used before. Do you want to open it?",
    },
    TR_PASSPHRASE_WALLET_CONFIRMATION_STEP1_OPEN_UNUSED_WALLET_DESCRIPTION_ERROR: {
        id: 'TR_PASSPHRASE_WALLET_CONFIRMATION_STEP1_OPEN_UNUSED_WALLET_DESCRIPTION_ERROR',
        defaultMessage:
            'Your wallet may appear empty until your internet connection is restored. Do you want to open it?',
    },
    TR_PASSPHRASE_WALLET_CONFIRMATION_STEP1_OPEN_UNUSED_WALLET_BUTTON: {
        id: 'TR_PASSPHRASE_WALLET_CONFIRMATION_STEP1_OPEN_UNUSED_WALLET_BUTTON',
        defaultMessage: 'Yes, open',
    },
    TR_PASSPHRASE_WALLET_CONFIRMATION_STEP1_OPEN_WITH_FUNDS_DESCRIPTION: {
        id: 'TR_PASSPHRASE_WALLET_CONFIRMATION_STEP1_OPEN_WITH_FUNDS_DESCRIPTION',
        defaultMessage: 'Expecting a Passphrase wallet with funds?',
    },
    TR_PASSPHRASE_WALLET_CONFIRMATION_STEP1_OPEN_WITH_FUNDS_BUTTON: {
        id: 'TR_PASSPHRASE_WALLET_CONFIRMATION_STEP1_OPEN_WITH_FUNDS_BUTTON',
        defaultMessage: 'Try again',
    },
    TR_PASSPHRASE_WALLET_CONFIRMATION_STEP2_TITLE: {
        id: 'TR_PASSPHRASE_WALLET_CONFIRMATION_STEP2_TITLE',
        defaultMessage: 'Passphrase best practices',
    },
    TR_PASSPHRASE_WALLET_CONFIRMATION_STEP2_WARNING: {
        id: 'TR_PASSPHRASE_WALLET_CONFIRMATION_STEP2_WARNING',
        defaultMessage:
            'No one can recover your passphrase or wallet backup, not even Trezor Support.',
    },
    TR_PASSPHRASE_WALLET_CONFIRMATION_STEP2_ITEM1_DESCRIPTION: {
        id: 'TR_PASSPHRASE_WALLET_CONFIRMATION_STEP2_ITEM1_DESCRIPTION',
        defaultMessage:
            'Write your passphrase on paper & keep it away from anything digital—no cloud storage, USB, internet, or phones.',
    },
    TR_PASSPHRASE_WALLET_CONFIRMATION_STEP2_ITEM2_DESCRIPTION: {
        id: 'TR_PASSPHRASE_WALLET_CONFIRMATION_STEP2_ITEM2_DESCRIPTION',
        defaultMessage:
            'Store it in a secure location, separate from both your wallet backup and Trezor.',
    },
    TR_PASSPHRASE_WALLET_CONFIRMATION_STEP2_ITEM3_DESCRIPTION: {
        id: 'TR_PASSPHRASE_WALLET_CONFIRMATION_STEP2_ITEM3_DESCRIPTION',
        defaultMessage: 'Never share it with anyone, not even with Trezor Support.',
    },
    TR_PASSPHRASE_WALLET_CONFIRMATION_STEP2_BUTTON: {
        id: 'TR_PASSPHRASE_WALLET_CONFIRMATION_STEP2_BUTTON',
        defaultMessage: 'Got it',
    },
    TR_PASSPHRASE_WALLET_CONFIRMATION_STEP3_TITLE: {
        id: 'TR_PASSPHRASE_WALLET_CONFIRMATION_STEP3_TITLE',
        defaultMessage: 'Confirm passphrase',
    },
    TR_PASSPHRASE_WALLET_CONFIRMATION_STEP3_WARNING: {
        id: 'TR_PASSPHRASE_WALLET_CONFIRMATION_STEP3_WARNING',
        defaultMessage:
            'Write it down on paper, store it in a safe place, and keep it away from anything digital. No one can recover it, not even Trezor Support.',
    },
    TR_PASSPHRASE_CREATE_NEW_HEADING: {
        id: 'TR_PASSPHRASE_CREATE_NEW_HEADING',
        defaultMessage: 'Create your passphrase',
    },
    TR_PASSPHRASE_OPEN_USED_HEADING: {
        id: 'TR_PASSPHRASE_OPEN_USED_HEADING',
        defaultMessage: 'Open previously used',
    },
    TR_PASSPHRASE_DESCRIPTION_ITEM1: {
        id: 'TR_PASSPHRASE_DESCRIPTION_ITEM1',
        defaultMessage: "It's important to first learn how a passphrase works.",
    },
    TR_PASSPHRASE_DESCRIPTION_ITEM2: {
        id: 'TR_PASSPHRASE_DESCRIPTION_ITEM2',
        defaultMessage: 'A passphrase opens a wallet secured by that exact phrase.',
    },
    TR_PASSPHRASE_DESCRIPTION_ITEM3: {
        id: 'TR_PASSPHRASE_DESCRIPTION_ITEM3',
        defaultMessage:
            'No one can recover your passphrase or wallet backup, not even Trezor Support.',
    },
    TR_PASSPHRASE_EXAMPLES: {
        id: 'TR_PASSPHRASE_EXAMPLES',
        defaultMessage: 'Examples',
    },
    TR_PASSPHRASE_EXAMPLES_ITEM1_DESCRIPTION: {
        id: 'TR_PASSPHRASE_EXAMPLES_ITEM1_DESCRIPTION',
        defaultMessage: 'freeway oppose spinout managing',
        dynamic: true,
    },
    TR_PASSPHRASE_EXAMPLES_ITEM1_HEADING: {
        id: 'TR_PASSPHRASE_EXAMPLES_ITEM1_HEADING',
        defaultMessage: 'Enter a few unique random words.',
        dynamic: true,
    },
    TR_PASSPHRASE_EXAMPLES_ITEM2_DESCRIPTION: {
        id: 'TR_PASSPHRASE_EXAMPLES_ITEM2_DESCRIPTION',
        defaultMessage: 'aM7xQ9zLpV',
        dynamic: true,
    },
    TR_PASSPHRASE_EXAMPLES_ITEM2_HEADING: {
        id: 'TR_PASSPHRASE_EXAMPLES_ITEM2_HEADING',
        defaultMessage: 'Use 10+ characters: mix uppercase, lowercase, and numbers.',
        dynamic: true,
    },
    TR_PASSPHRASE_EXAMPLES_ITEM3_DESCRIPTION: {
        id: 'TR_PASSPHRASE_EXAMPLES_ITEM3_DESCRIPTION',
        defaultMessage: 'Red clouds drifted above the silent forest as shadows stretched.',
        dynamic: true,
    },
    TR_PASSPHRASE_EXAMPLES_ITEM3_HEADING: {
        id: 'TR_PASSPHRASE_EXAMPLES_ITEM3_HEADING',
        defaultMessage:
            'Create a sentence only you would come up with—avoid quotes and famous lines.',
        dynamic: true,
    },
    TR_DEVICE_DISCONNECTED_TOOLTIP_TITLE: {
        id: 'TR_DEVICE_DISCONNECTED_TOOLTIP_TITLE',
        defaultMessage: 'View balances without your Trezor connected',
    },
    TR_DEVICE_DISCONNECTED_TOOLTIP_ITEM_1: {
        id: 'TR_DEVICE_DISCONNECTED_TOOLTIP_ITEM_1',
        defaultMessage: 'Enable auto-eject to hide your balances when you disconnect your Trezor.',
    },
    TR_DEVICE_DISCONNECTED_TOOLTIP_ITEM_2: {
        id: 'TR_DEVICE_DISCONNECTED_TOOLTIP_ITEM_2',
        defaultMessage: "Assets can't be moved or swapped without a connected Trezor.",
    },
    TR_DEVICE_DISCONNECTED_TOOLTIP_BUTTON_PRIMARY: {
        id: 'TR_DEVICE_DISCONNECTED_TOOLTIP_BUTTON_PRIMARY',
        defaultMessage: 'Got it',
    },
    TR_DEVICE_DISCONNECTED_TOOLTIP_BUTTON_SECONDARY: {
        id: 'TR_DEVICE_DISCONNECTED_TOOLTIP_BUTTON_SECONDARY',
        defaultMessage: 'Enable auto-eject',
    },
    TR_CONNECT_DEVICE_GENERIC_PROMO_TITLE: {
        id: 'TR_CONNECT_DEVICE_GENERIC_PROMO_TITLE',
        defaultMessage: 'Trezor disconnected',
    },
    TR_CONNECT_DEVICE_GENERIC_PROMO_DESCRIPTION: {
        id: 'TR_CONNECT_DEVICE_GENERIC_PROMO_DESCRIPTION',
        defaultMessage: 'Connect your Trezor to continue.',
    },
    TR_SELECT_TREZOR: {
        id: 'TR_SELECT_TREZOR',
        defaultMessage: 'Select Trezor',
    },
    TR_SELECT_TREZOR_TO_CONTINUE: {
        id: 'TR_SELECT_TREZOR_TO_CONTINUE',
        defaultMessage: 'Select your Trezor to continue.',
    },
    TR_KEEP_RUNNING_IN_BACKGROUND: {
        id: 'TR_KEEP_RUNNING_IN_BACKGROUND',
        defaultMessage: 'Keep running in background',
    },
    TR_BRIDGE: {
        id: 'TR_BRIDGE',
        defaultMessage: 'Trezor Bridge',
    },
    TR_BRIDGE_REQUESTED_DESCRIPTION: {
        id: 'TR_BRIDGE_REQUESTED_DESCRIPTION',
        defaultMessage:
            'Another app requested Trezor Suite to connect with your Trezor. Keep Trezor Suite running in the background and try the action again in the other app.',
    },
    TR_BRIDGE_GO_TO_WALLET_DESCRIPTION: {
        id: 'TR_BRIDGE_GO_TO_WALLET_DESCRIPTION',
        defaultMessage:
            "Are you sure? Your device can only be used by one app at a time. If you're currently using another app with your Trezor, finish that session first.",
    },
    TR_BRIDGE_TIP_AUTOSTART: {
        id: 'TR_BRIDGE_TIP_AUTOSTART',
        defaultMessage:
            'Tip: Enable Trezor Suite to start automatically and run in the background for smoother interaction with third-party apps.',
    },
    TR_BRIDGE_NEEDED_DESCRIPTION: {
        id: 'TR_BRIDGE_NEEDED_DESCRIPTION',
        defaultMessage:
            "Your browser isn't supported. For the best experience, download and run the Trezor Suite desktop app in the background, or use a supported Chromium-based browser that is compatible with WebUSB.",
    },
    TR_OPEN_TREZOR_SUITE_DESKTOP: {
        id: 'TR_OPEN_TREZOR_SUITE_DESKTOP',
        defaultMessage: 'Open the Trezor Suite desktop app',
    },
    TR_AUTO_START: {
        id: 'TR_AUTO_START',
        defaultMessage: 'Start Trezor Suite automatically',
    },
    TR_AUTO_START_DESCRIPTION: {
        id: 'TR_AUTO_START_DESCRIPTION',
        defaultMessage:
            'Start Trezor Suite automatically in the background when you log in to your computer.',
    },
    TR_SHOW_ON_TRAY: {
        id: 'TR_SHOW_ON_TRAY',
        defaultMessage: 'Show icon in tray',
    },
    TR_SHOW_ON_TRAY_DESCRIPTION: {
        id: 'TR_SHOW_ON_TRAY_DESCRIPTION',
        defaultMessage: 'Monitor when Trezor Suite is running in the background.',
    },
    TR_CUSTOM_FEE_TOO_LOW_WARNING: {
        id: 'TR_CUSTOM_FEE_TOO_LOW_WARNING',
        defaultMessage:
            'A fee this low may leave your transaction pending for a long time or prevent it from being confirmed.',
    },
    TR_CUSTOM_FEE_BELOW_BASE_FEE_WARNING: {
        id: 'TR_CUSTOM_FEE_BELOW_BASE_FEE_WARNING',
        defaultMessage:
            "This is below the current base fee of {baseFee}. Your transaction can't be included until the base fee drops.",
    },
    TR_BUMP_FEE_DISABLED_TOOLTIP: {
        id: 'TR_BUMP_FEE_DISABLED_TOOLTIP',
        defaultMessage:
            'To speed up your transactions, increase the fee on the oldest pending transaction in the queue (by nonce), as transactions must be confirmed in order. If you want to speed up this transaction specifically, open its detail and use the "Speed up" option. <a>Learn more</a>',
    },
    TR_BUMP_FEE_NONCE_GAP_WARNING: {
        id: 'TR_BUMP_FEE_NONCE_GAP_WARNING',
        defaultMessage:
            "There is a gap before this nonce, so it won't confirm. Re-send the transaction with nonce {nonce} to unblock it.",
    },
    TR_PENDING_NONCE_SUPERSEDED_WARNING: {
        id: 'TR_PENDING_NONCE_SUPERSEDED_WARNING',
        defaultMessage:
            "This transaction's nonce was already used by a confirmed transaction, so it can't confirm. Re-send it with nonce {nonce}.",
    },
    TR_TRANSACTION_NONCE_TOOLTIP: {
        id: 'TR_TRANSACTION_NONCE_TOOLTIP',
        defaultMessage: 'Nonce: {nonce}',
    },
    TR_TREZOR_CONNECT: {
        id: 'TR_TREZOR_CONNECT',
        defaultMessage: 'Trezor Connect',
    },
    TR_CONNECT_MODAL_REMEMBER: {
        id: 'TR_CONNECT_MODAL_REMEMBER',
        defaultMessage: 'Always allow for this app',
    },
    TR_CONNECT_PROCESS_UNIDENTIFIED: {
        id: 'TR_CONNECT_PROCESS_UNIDENTIFIED',
        defaultMessage: "Suite couldn't identify which app this is.",
    },
    TR_WALLETCONNECT_SERVICE_VERIFIED: {
        id: 'TR_WALLETCONNECT_SERVICE_VERIFIED',
        defaultMessage: 'Verified service',
    },
    TR_WALLETCONNECT_SERVICE_UNKNOWN: {
        id: 'TR_WALLETCONNECT_SERVICE_UNKNOWN',
        defaultMessage: 'Unknown service',
    },
    TR_WALLETCONNECT_SERVICE_DANGEROUS: {
        id: 'TR_WALLETCONNECT_SERVICE_DANGEROUS',
        defaultMessage: 'Dangerous service',
    },
    TR_WALLETCONNECT_REQUEST: {
        id: 'TR_WALLETCONNECT_REQUEST',
        defaultMessage: 'A WalletConnect app is requesting to connect.',
    },
    TR_WALLETCONNECT_REQUEST_EXPIRED: {
        id: 'TR_WALLETCONNECT_REQUEST_EXPIRED',
        defaultMessage: 'This request has expired. Return to the app and try again.',
    },
    TR_WALLETCONNECT_IS_SCAM: {
        id: 'TR_WALLETCONNECT_IS_SCAM',
        defaultMessage: 'We detected a scam attempt and blocked it for your safety.',
    },
    TR_WALLETCONNECT_UNABLE_TO_VERIFY: {
        id: 'TR_WALLETCONNECT_UNABLE_TO_VERIFY',
        defaultMessage:
            "We couldn't verify the authenticity of this request. Ensure you trust the source before proceeding.",
    },
    TR_WALLETCONNECT_ADD_CONNECTION: {
        id: 'TR_WALLETCONNECT_ADD_CONNECTION',
        defaultMessage: 'Add connection',
    },
    TR_WALLETCONNECT_ADD_CONNECTION_DESC: {
        id: 'TR_WALLETCONNECT_ADD_CONNECTION_DESC',
        defaultMessage: 'Paste the connection string from WalletConnect.',
    },
    TR_WALLETCONNECT_ADD_CONNECTION_PLACEHOLDER: {
        id: 'TR_WALLETCONNECT_ADD_CONNECTION_PLACEHOLDER',
        defaultMessage: 'WalletConnect string',
    },
    TR_BLUETOOTH: {
        id: 'TR_BLUETOOTH',
        defaultMessage: 'Bluetooth',
    },
    TR_DONE_REMOVING_TREZOR_FROM_SETTINGS: {
        id: 'TR_DONE_REMOVING_TREZOR_FROM_SETTINGS',
        defaultMessage: "I've removed it",
    },
    TR_SCAN_TREZORS_NEARBY: {
        id: 'TR_SCAN_TREZORS_NEARBY',
        defaultMessage: 'Scanning for nearby Trezors',
    },
    TR_CHECK_CONNECTED_TREZORS: {
        id: 'TR_CHECK_CONNECTED_TREZORS',
        defaultMessage: 'Checking for connected Trezors...',
    },
    TR_BLUETOOTH_CANNOT_OPEN_BLUETOOTH_SETTINGS_REMOVE_DEVICE: {
        id: 'TR_BLUETOOTH_CANNOT_OPEN_BLUETOOTH_SETTINGS_REMOVE_DEVICE',
        defaultMessage:
            "Unable to open Bluetooth settings. Go to your device's settings manually. If your Trezor appears in the Bluetooth list, remove it and then pair it again.",
    },
    TR_BLUETOOTH_OPEN_BLUETOOTH_SETTINGS: {
        id: 'TR_BLUETOOTH_OPEN_BLUETOOTH_SETTINGS',
        defaultMessage: 'Open Bluetooth settings',
    },
    TR_BLUETOOTH_CANNOT_OPEN_BLUETOOTH_SETTINGS: {
        id: 'TR_BLUETOOTH_CANNOT_OPEN_BLUETOOTH_SETTINGS',
        defaultMessage: 'Unable to open Bluetooth settings. Enable Bluetooth manually.',
    },
    TR_BLUETOOTH_REMOVE_FROM_BLUETOOTH_SETTINGS: {
        id: 'TR_BLUETOOTH_REMOVE_FROM_BLUETOOTH_SETTINGS',
        defaultMessage: 'Remove your Trezor from Bluetooth settings',
    },
    TR_BLUETOOTH_UNPAIRING: {
        id: 'TR_BLUETOOTH_UNPAIRING',
        defaultMessage: 'Unpairing Bluetooth device...',
    },
    TR_BLUETOOTH_REMOVE_FROM_BLUETOOTH_SETTINGS_DESCRIPTION: {
        id: 'TR_BLUETOOTH_REMOVE_FROM_BLUETOOTH_SETTINGS_DESCRIPTION',
        defaultMessage:
            "To unpair completely, make sure you remove your Trezor from your computer's Bluetooth settings. If not, your Trezor won't appear in Trezor Suite when you try to pair it again.",
    },
    TR_BLUETOOTH_VERSION_NOT_COMPATIBLE_LINE1: {
        id: 'TR_BLUETOOTH_VERSION_NOT_COMPATIBLE_LINE1',
        defaultMessage: 'Bluetooth version not supported',
    },
    TR_BLUETOOTH_VERSION_NOT_COMPATIBLE_LINE2: {
        id: 'TR_BLUETOOTH_VERSION_NOT_COMPATIBLE_LINE2',
        defaultMessage:
            "Your computer's Bluetooth version doesn't support Trezor Suite. Use a cable or an adapter that supports Bluetooth 5.0 or higher.",
    },
    TR_BLUETOOTH_TURNED_OFF: {
        id: 'TR_BLUETOOTH_TURNED_OFF',
        defaultMessage: 'Bluetooth is turned off',
    },
    TR_TURN_ON_BLUETOOTH_CTA: {
        id: 'TR_TURN_ON_BLUETOOTH_CTA',
        defaultMessage: 'Turn on Bluetooth',
        description:
            'Button text to turn on Bluetooth in the modal when the Bluetooth is turned off',
    },
    TR_BLUETOOTH_DEVICE_TURNED_ON_UNLOCKED_HEADING: {
        id: 'TR_BLUETOOTH_DEVICE_TURNED_ON_UNLOCKED_HEADING',
        defaultMessage: 'Make sure your Trezor is turned on and unlocked.',
        description: 'Displayed as hints of bluetooth connection in connect modal',
    },
    TR_BLUETOOTH_MANUAL_PAIR_DEVICE_GUIDE_HEADING: {
        id: 'TR_BLUETOOTH_MANUAL_PAIR_DEVICE_GUIDE_HEADING',
        defaultMessage: 'Manually pair your Trezor',
        description: 'Displayed as hints of bluetooth connection in connect modal',
    },
    TR_BLUETOOTH_MANUAL_PAIR_DEVICE_GUIDE_DESCRIPTION: {
        id: 'TR_BLUETOOTH_MANUAL_PAIR_DEVICE_GUIDE_DESCRIPTION',
        defaultMessage: "Go to your Trezor's Menu > Pair & Connect > Pair new device",
        description: 'Displayed as hints of bluetooth connection in connect modal',
    },
    TR_BLUETOOTH_REQUIRE_MANUAL_PAIRING: {
        id: 'TR_BLUETOOTH_REQUIRE_MANUAL_PAIRING',
        defaultMessage: 'Your Trezor needs to be paired manually',
    },
    TR_BLUETOOTH_REQUIRE_MANUAL_PAIRING_TEXT: {
        id: 'TR_BLUETOOTH_REQUIRE_MANUAL_PAIRING_TEXT',
        defaultMessage:
            "Your system doesn't support automatic pairing in Trezor Suite. To connect, open your Bluetooth settings and pair your Trezor manually.",
    },
    TR_DONE: {
        id: 'TR_DONE',
        defaultMessage: 'Done',
    },
    TR_ALLOW_BLUETOOTH_CTA: {
        id: 'TR_ALLOW_BLUETOOTH_CTA',
        defaultMessage: 'Allow',
        description:
            'Button text to allow Bluetooth permissions in the modal when the Bluetooth permissions are denied',
    },
    TR_BLUETOOTH_TURNED_OFF_TEXT: {
        id: 'TR_BLUETOOTH_TURNED_OFF_TEXT',
        defaultMessage:
            'Bluetooth is currently turned off on this computer. Go to System Settings > Bluetooth and turn on Bluetooth.',
    },
    TR_BLUETOOTH_ALLOW_BLUETOOTH_PERMISSIONS: {
        id: 'TR_BLUETOOTH_ALLOW_BLUETOOTH_PERMISSIONS',
        defaultMessage: 'Allow Bluetooth permissions',
    },
    TR_BLUETOOTH_OR_CONNECT_VIA_CABLE: {
        id: 'TR_BLUETOOTH_OR_CONNECT_VIA_CABLE',
        defaultMessage: 'Allow Bluetooth permissions',
    },
    TR_BLUETOOTH_CANNOT_OPEN_BLUETOOTH_SETTINGS_PERMISSIONS: {
        id: 'TR_BLUETOOTH_CANNOT_OPEN_BLUETOOTH_SETTINGS_PERMISSIONS',
        defaultMessage:
            'Unable to open permission settings. Go to Settings > Privacy & Security > Bluetooth to adjust permissions.',
    },
    TR_BLUETOOTH_CONNECT: {
        id: 'TR_BLUETOOTH_CONNECT',
        defaultMessage: 'Connect',
    },
    TR_BLUETOOTH_CONNECTED: {
        id: 'TR_BLUETOOTH_CONNECTED',
        defaultMessage: 'Connected',
    },
    TR_BLUETOOTH_CONNECTING: {
        id: 'TR_BLUETOOTH_CONNECTING',
        defaultMessage: 'Connecting',
    },
    TR_BLUETOOTH_DISCONNECTED_BUT_WAITING: {
        id: 'TR_BLUETOOTH_DISCONNECTED_BUT_WAITING',
        defaultMessage: 'Waiting',
    },
    TR_BLUETOOTH_TRY_AGAIN: {
        id: 'TR_BLUETOOTH_TRY_AGAIN',
        defaultMessage: 'Try again',
    },
    TR_BLUETOOTH_PAIRING: {
        id: 'TR_BLUETOOTH_PAIRING',
        defaultMessage: 'Pairing Bluetooth device...',
    },
    TR_BLUETOOTH_PAIRED: {
        id: 'TR_BLUETOOTH_PAIRED',
        defaultMessage: 'Paired',
    },
    TR_BLUETOOTH_PAIRING_FAILED: {
        id: 'TR_BLUETOOTH_PAIRING_FAILED',
        defaultMessage: 'Bluetooth pairing failed',
    },
    TR_BLUETOOTH_CHECK_TIPS_TRY_AGAIN: {
        id: 'TR_BLUETOOTH_CHECK_TIPS_TRY_AGAIN',
        defaultMessage: 'Check tips & try again',
    },
    TR_BLUETOOTH_SCAN_AGAIN: {
        id: 'TR_BLUETOOTH_SCAN_AGAIN',
        defaultMessage: 'Scan again',
    },
    TR_PAIR_AGAIN: {
        id: 'TR_PAIR_AGAIN',
        defaultMessage: 'Pair again',
    },
    TR_NO_CONNECTED_APPS: {
        id: 'TR_NO_CONNECTED_APPS',
        defaultMessage: 'No connected apps',
    },
    TR_WALLETCONNECT: {
        id: 'TR_WALLETCONNECT',
        defaultMessage: 'WalletConnect',
    },
    TR_ADD_WALLETCONNECT: {
        id: 'TR_ADD_WALLETCONNECT',
        defaultMessage: 'Add with WalletConnect',
    },
    TR_FORGET: {
        id: 'TR_FORGET',
        defaultMessage: 'Forget',
    },
    TR_FORGET_ALL_PERMISSIONS: {
        id: 'TR_FORGET_ALL_PERMISSIONS',
        defaultMessage: 'Forget all permissions',
    },
    TR_FORGET_PERMISSION: {
        id: 'TR_FORGET_PERMISSION',
        defaultMessage: 'Remove permission',
    },
    TR_CONNECT_ADDRESS_CONFIRMATION_SUCCESS: {
        id: 'TR_CONNECT_ADDRESS_CONFIRMATION_SUCCESS',
        defaultMessage: 'Accounts exported successfully',
    },
    TR_CONNECT_ADDRESS_CONFIRMATION_DESCRIPTION: {
        id: 'TR_CONNECT_ADDRESS_CONFIRMATION_DESCRIPTION',
        defaultMessage:
            'Before continuing, verify that the addresses exported to {thirdParty} match exactly with those displayed on your Trezor.',
    },
    TR_ADDRESSES: {
        id: 'TR_ADDRESSES',
        defaultMessage: 'Addresses',
    },
    TR_VERIFYING: {
        id: 'TR_VERIFYING',
        defaultMessage: 'Verifying',
    },
    TR_CONNECTED_TO: {
        id: 'TR_CONNECTED_TO',
        defaultMessage: 'Connected to',
    },
    TR_ACCOUNT: {
        id: 'TR_ACCOUNT',
        defaultMessage: 'Account',
    },
    TR_SELECT_FEE: {
        id: 'TR_SELECT_FEE',
        defaultMessage: 'Select fee',
    },
    TR_NOT_ENOUGH_FUNDS: {
        id: 'TR_NOT_ENOUGH_FUNDS',
        defaultMessage:
            "You don't have enough funds in this account. Select another account to continue.",
    },
    TR_SIGN_EIP712_TYPED_DATA: {
        id: 'TR_SIGN_EIP712_TYPED_DATA',
        defaultMessage: 'Sign EIP-712 typed data',
    },
    TR_CONNECT_ERROR_GENERIC_DESCRIPTION: {
        id: 'TR_CONNECT_ERROR_GENERIC_DESCRIPTION',
        defaultMessage: 'There was an error during the Trezor Connect request.',
    },
    TR_CONNECT_ERROR_CANCELED: {
        id: 'TR_CONNECT_ERROR_CANCELED',
        defaultMessage: 'Request was canceled by the user',
    },
    TR_CONNECT_ERROR_POPUP_BLOCKED: {
        id: 'TR_CONNECT_ERROR_POPUP_BLOCKED',
        defaultMessage:
            'Your browser blocked the popup window. Allow popups for this website and try again.',
    },
    TR_CONNECT_ERROR_HANDSHAKE_TIMEOUT: {
        id: 'TR_CONNECT_ERROR_HANDSHAKE_TIMEOUT',
        defaultMessage: 'The connection timed out. Try again.',
    },
    TR_CONNECT_ERROR_IFRAME_BLOCKED: {
        id: 'TR_CONNECT_ERROR_IFRAME_BLOCKED',
        defaultMessage:
            "Your browser blocked the connection. Check your content blocker or browser's privacy settings.",
    },
    TR_CONNECT_ERROR_ENV_NOT_SUPPORTED: {
        id: 'TR_CONNECT_ERROR_ENV_NOT_SUPPORTED',
        defaultMessage: "Your browser or environment doesn't support Trezor Connect.",
    },
    TR_CONNECT_ERROR_STORAGE_ACCESS_DENIED: {
        id: 'TR_CONNECT_ERROR_STORAGE_ACCESS_DENIED',
        defaultMessage:
            "Your browser denied storage access. Check your browser's privacy settings and try again.",
    },
    TR_NO_CONNECTED_APPS_DESCRIPTION: {
        id: 'TR_NO_CONNECTED_APPS_DESCRIPTION',
        defaultMessage: 'Use your Trezor with third-party apps and wallets to manage your assets.',
    },
    TR_CONNECT_APP_SILENT_MODE: {
        id: 'TR_CONNECT_APP_SILENT_MODE',
        defaultMessage: 'Keep Trezor Suite hidden',
    },
    TR_CONNECT_APP_SILENT_MODE_DESCRIPTION: {
        id: 'TR_CONNECT_APP_SILENT_MODE_DESCRIPTION',
        defaultMessage:
            'Trezor Suite will only open when your action is needed, such as entering your PIN or passphrase.',
    },
    TR_PERMISSION_READ_ADDRESS: {
        id: 'TR_PERMISSION_READ_ADDRESS',
        defaultMessage: 'Read an address derived on your Trezor',
    },
    TR_PERMISSION_READ_XPUB: {
        id: 'TR_PERMISSION_READ_XPUB',
        defaultMessage: 'Read an extended public key from your Trezor',
    },
    TR_PERMISSION_READ_ACCOUNT_INFO: {
        id: 'TR_PERMISSION_READ_ACCOUNT_INFO',
        defaultMessage: 'Read account info (balances, transactions) from your Trezor',
    },
    TR_PERMISSION_READ_FEATURES: {
        id: 'TR_PERMISSION_READ_FEATURES',
        defaultMessage: 'Read device model, firmware, and capabilities',
    },
    TR_PERMISSION_SIGN: {
        id: 'TR_PERMISSION_SIGN',
        defaultMessage: 'Allow transaction and data signing on Trezor',
    },
    TR_PERMISSION_SIGN_MESSAGE: {
        id: 'TR_PERMISSION_SIGN_MESSAGE',
        defaultMessage: 'Allow message signing on Trezor',
    },
    TR_PERMISSION_VERIFY_MESSAGE: {
        id: 'TR_PERMISSION_VERIFY_MESSAGE',
        defaultMessage: 'Display a signed message on Trezor for verification',
    },
    TR_PERMISSION_MANAGEMENT: {
        id: 'TR_PERMISSION_MANAGEMENT',
        defaultMessage: 'Change device settings',
    },
    TR_PERMISSION_PUSH_TX: {
        id: 'TR_PERMISSION_PUSH_TX',
        defaultMessage: 'Broadcast transactions to the blockchain',
    },
    TR_PERMISSION_CUSTOM_MESSAGE: {
        id: 'TR_PERMISSION_CUSTOM_MESSAGE',
        defaultMessage: 'Run custom operations',
    },
    TR_GRANT_PERMISSIONS: {
        id: 'TR_GRANT_PERMISSIONS',
        defaultMessage: 'Grant permissions',
    },
    TR_GRANT_PERMISSIONS_DESCRIPTION: {
        id: 'TR_GRANT_PERMISSIONS_DESCRIPTION',
        defaultMessage:
            'This app wants to connect with Trezor Suite and needs the following permissions.',
    },
    TR_NO_PERMISSIONS_REQUESTED: {
        id: 'TR_NO_PERMISSIONS_REQUESTED',
        defaultMessage: 'No permissions requested',
    },
    TR_PERMISSIONS: {
        id: 'TR_PERMISSIONS',
        defaultMessage: 'Permissions',
    },
    TR_OPTIONAL: {
        id: 'TR_OPTIONAL',
        defaultMessage: 'Optional',
    },
    TR_WALLETCONNECT_REQUIRED_NETWORKS_NOT_ACTIVATED: {
        id: 'TR_WALLETCONNECT_REQUIRED_NETWORKS_NOT_ACTIVATED',
        defaultMessage:
            'Some required networks are inactive. Activate them to use all app features.',
    },
    TR_WALLETCONNECT_NO_NETWORKS_ACTIVATED: {
        id: 'TR_WALLETCONNECT_NO_NETWORKS_ACTIVATED',
        defaultMessage:
            'To connect to the app, activate at least one supported network in Settings.',
    },
    TR_STANDALONE_BRIDGE_DEPRECATED: {
        id: 'TR_STANDALONE_BRIDGE_DEPRECATED',
        defaultMessage: 'Trezor Bridge has been deprecated',
    },
    TR_STANDALONE_BRIDGE_DEPRECATED_DESCRIPTION: {
        id: 'TR_STANDALONE_BRIDGE_DEPRECATED_DESCRIPTION',
        defaultMessage:
            'We recommend <a>uninstalling</a> Trezor Bridge as described in this article. Keeping it installed may cause issues with your Trezor in future releases.',
    },
    TR_REQUESTED_NETWORKS: {
        id: 'TR_REQUESTED_NETWORKS',
        defaultMessage: 'Requested networks',
    },
    TR_COULD_NOT_PARSE: {
        id: 'TR_COULD_NOT_PARSE',
        defaultMessage: 'Failed to parse the input',
    },
    TR_VERIFICATION_CANCELED: {
        id: 'TR_VERIFICATION_CANCELED',
        defaultMessage: 'Verification canceled',
    },
    TR_DONT_ASK_AGAIN: {
        id: 'TR_DONT_ASK_AGAIN',
        defaultMessage: "Don't ask again",
    },
    TR_RUN_IN_BACKGROUND_TITLE: {
        id: 'TR_RUN_IN_BACKGROUND_TITLE',
        defaultMessage: 'Run Trezor Suite in the background',
    },
    TR_RUN_IN_BACKGROUND_DESCRIPTION: {
        id: 'TR_RUN_IN_BACKGROUND_DESCRIPTION',
        defaultMessage:
            'Keep Trezor Suite running in the background for a better experience—this enables auto-launch when your Trezor is connected and seamless connection with third-party wallets.',
    },
    TR_RUN_IN_BACKGROUND: {
        id: 'TR_RUN_IN_BACKGROUND',
        defaultMessage: 'Run in background',
    },
    TR_QUIT_NOW: {
        id: 'TR_QUIT_NOW',
        defaultMessage: 'Quit now',
    },
    TR_TURN_ON_SECURE_SYNC: {
        id: 'TR_TURN_ON_SECURE_SYNC',
        defaultMessage: 'Turn on',
    },
    TR_SWITCH_ANYWAY: {
        id: 'TR_SWITCH_ANYWAY',
        defaultMessage: 'Yes, switch',
    },
    TR_TURN_ON_SECURE_SYNC_LABELS_MODAL_HEADING: {
        id: 'TR_TURN_ON_SECURE_SYNC_LABELS_MODAL_HEADING',
        defaultMessage: 'Turn on Suite Sync',
    },
    TR_SUITE_SYNC_ENABLED_SUCCESS: {
        id: 'TR_SUITE_SYNC_ENABLED_SUCCESS',
        defaultMessage: 'Suite Sync turned on.',
    },
    TR_TURN_ON_SECURE_SYNC_DATA_STORED_LOCALLY: {
        id: 'TR_TURN_ON_SECURE_SYNC_DATA_STORED_LOCALLY',
        defaultMessage: 'Securely sync your labels and names between mobile & desktop.',
    },
    TR_TURN_ON_SECURE_SYNC_DATA_LABELS: {
        id: 'TR_TURN_ON_SECURE_SYNC_DATA_LABELS',
        defaultMessage: 'Name your wallets, personalize accounts, and label transactions.',
    },
    TR_TURN_ON_SECURE_SYNC_ONLY_AUTHORIZED_DEVICES: {
        id: 'TR_TURN_ON_SECURE_SYNC_ONLY_AUTHORIZED_DEVICES',
        defaultMessage: 'Only devices you approve using your Trezor can access your labels.',
    },
    TR_TURN_ON_SECURE_SYNC_MIGRATION: {
        id: 'TR_TURN_ON_SECURE_SYNC_MIGRATION',
        defaultMessage: 'Your existing labels will be migrated automatically.',
    },
    TR_TURN_ON_SECURE_SYNC_FW_UPDATE_MODAL_HEADING: {
        id: 'TR_TURN_ON_SECURE_SYNC_FW_UPDATE_MODAL_HEADING',
        defaultMessage: 'Firmware update required',
    },
    TR_FW_UPDATE_REQUIRED_MODAL_DESCRIPTION: {
        id: 'TR_FW_UPDATE_REQUIRED_MODAL_DESCRIPTION',
        defaultMessage: 'Update firmware on the device {name} to continue',
    },
    TR_TURN_ON_SECURE_SYNC_FW_UPDATE_MODAL_UPGRADE: {
        id: 'TR_TURN_ON_SECURE_SYNC_FW_UPDATE_MODAL_UPGRADE',
        defaultMessage: 'Update',
    },
    TR_TURN_ON_SECURE_SYNC_FW_UPDATE_MODAL_NOT_NOW: {
        id: 'TR_TURN_ON_SECURE_SYNC_FW_UPDATE_MODAL_NOT_NOW',
        defaultMessage: 'Not now',
    },
    TR_SUITE_SYNC_ERROR_DEVICE_CANCELLED: {
        id: 'TR_SUITE_SYNC_ERROR_DEVICE_CANCELLED',
        defaultMessage: 'Suite Sync activation was canceled on your Trezor.',
    },
    TR_SUITE_SYNC_ERROR_DEVICE_ERROR: {
        id: 'TR_SUITE_SYNC_ERROR_DEVICE_ERROR',
        defaultMessage: 'Failed to communicate with your Trezor.',
    },
    TR_SUITE_SYNC_ERROR_UPDATE_FAILED: {
        id: 'TR_SUITE_SYNC_ERROR_UPDATE_FAILED',
        defaultMessage: 'Failed to update Suite Sync data.',
    },
    TR_SUITE_SYNC_ERROR_UNAVAILABLE: {
        id: 'TR_SUITE_SYNC_ERROR_UNAVAILABLE',
        defaultMessage: 'Suite Sync is unavailable on this device.',
    },
    TR_SUITE_SYNC_ERROR_LAZY_LOADING: {
        id: 'TR_SUITE_SYNC_ERROR_LAZY_LOADING',
        defaultMessage:
            'Something went wrong. Try reloading the app. If the issue persists, contact Trezor Support.',
    },
    TR_SWITCH_TO_LEGACY_LABELING_MODAL_HEADING: {
        id: 'TR_SWITCH_TO_LEGACY_LABELING_MODAL_HEADING',
        defaultMessage: 'Switch to legacy labeling?',
    },
    TR_SECURE_SYNC_LABELS_CANNOT_BE_MIGRATED: {
        id: 'TR_SECURE_SYNC_LABELS_CANNOT_BE_MIGRATED',
        defaultMessage: "Labels created with Suite Sync can't be migrated.",
    },
    TR_LEGACY_LABELS_CANNOT_BE_SYNCED_TO_MOBILE: {
        id: 'TR_LEGACY_LABELS_CANNOT_BE_SYNCED_TO_MOBILE',
        defaultMessage: "Legacy labeling doesn't sync labels to mobile devices.",
    },
    TR_SWITCH_ACCOUNT: {
        id: 'TR_SWITCH_ACCOUNT',
        defaultMessage: 'Switch account',
    },
    TR_DEFAULT_ACCOUNT: {
        id: 'TR_DEFAULT_ACCOUNT',
        defaultMessage: 'Default account',
    },
    TR_DOMAIN: {
        id: 'TR_DOMAIN',
        defaultMessage: 'Domain',
    },
    TR_REVIEW_TRANSACTION: {
        id: 'TR_REVIEW_TRANSACTION',
        defaultMessage: 'Review transaction',
    },
    TR_SIMULATION: {
        id: 'TR_SIMULATION',
        defaultMessage: 'Simulation',
    },
    TR_SIMULATION_POWERED_BY: {
        id: 'TR_SIMULATION_POWERED_BY',
        defaultMessage: 'Simulation powered by {provider}',
    },
    TR_SIMULATION_ERROR: {
        id: 'TR_SIMULATION_ERROR',
        defaultMessage: 'Unable to simulate transaction. Proceed at your own risk.',
    },
    TR_SIMULATION_WARNING: {
        id: 'TR_SIMULATION_WARNING',
        defaultMessage:
            'This transaction appears suspicious. Make sure you trust the source before continuing.',
    },
    TR_SIMULATION_MALICIOUS: {
        id: 'TR_SIMULATION_MALICIOUS',
        defaultMessage:
            "This transaction appears suspicious. To protect your assets, it's best not to proceed with this app.",
    },
    TR_SIMULATION_DISCLAIMER_OVERRIDE: {
        id: 'TR_SIMULATION_DISCLAIMER_OVERRIDE',
        defaultMessage: 'I understand the risks—proceed anyway.',
    },
    TR_CONTRACT_INFO: {
        id: 'TR_CONTRACT_INFO',
        defaultMessage: 'Contract info',
    },
    TR_PROTOCOL: {
        id: 'TR_PROTOCOL',
        defaultMessage: 'Protocol',
    },
    TR_CONTRACT_FUNCTION: {
        id: 'TR_CONTRACT_FUNCTION',
        defaultMessage: 'Contract function',
    },
    TR_SIMULATION_NO_ASSETS: {
        id: 'TR_SIMULATION_NO_ASSETS',
        defaultMessage: 'No changes to your assets were detected.',
    },
    TR_SIMULATION_SENDING_ASSET: {
        id: 'TR_SIMULATION_SENDING_ASSET',
        defaultMessage: 'Sending {amount}',
        description: 'An outgoing asset in a transaction simulation, e.g. "Sending 1 USDC".',
    },
    TR_SIMULATION_RECEIVING_ASSET: {
        id: 'TR_SIMULATION_RECEIVING_ASSET',
        defaultMessage: 'Receiving {amount}',
        description: 'An incoming asset in a transaction simulation, e.g. "Receiving 0.003 TSLAx".',
    },
    TR_SIMULATION_CROSS_CHAIN_ASSET: {
        id: 'TR_SIMULATION_CROSS_CHAIN_ASSET',
        defaultMessage: '{amount} on {chain}',
        description:
            'An asset moving on another chain as part of a bridge, e.g. "1 USDC on Arbitrum".',
    },
    TR_NETWORK_RESERVE_BANNER: {
        id: 'TR_NETWORK_RESERVE_BANNER',
        defaultMessage: "We've reserved {amount} {displaySymbol} to cover any extra network fees.",
    },
    TR_NETWORK_RESERVE_MANAGE: {
        defaultMessage: 'Manage',
        description: 'Link to manage network reserve.',
        id: 'TR_NETWORK_RESERVE_MANAGE',
    },
    TR_EXCHANGE_DETAIL_FEEDBACK_TITLE: {
        id: 'TR_EXCHANGE_DETAIL_FEEDBACK_TITLE',
        defaultMessage: 'How was your trading experience?',
    },
    TR_FEEDBACK_CARD_DESCRIPTION: {
        id: 'TR_FEEDBACK_CARD_DESCRIPTION',
        defaultMessage: "Tell us what's working and what's not—we read every reply.",
    },
    TR_FEEDBACK_CARD_SEND_FEEDBACK: {
        id: 'TR_FEEDBACK_CARD_SEND_FEEDBACK',
        defaultMessage: 'Send feedback',
    },
    TR_FEEDBACK_CARD_SUCCESS_TITLE: {
        id: 'TR_FEEDBACK_CARD_SUCCESS_TITLE',
        defaultMessage: 'Thanks!',
    },
    TR_FEEDBACK_CARD_SUCCESS_DESCRIPTION: {
        id: 'TR_FEEDBACK_CARD_SUCCESS_DESCRIPTION',
        defaultMessage: 'We value your feedback.',
    },
    TR_APPROVE_TITLE: {
        id: 'TR_APPROVE_TITLE',
        defaultMessage: 'Token approval',
    },
    TR_APPROVE_DESCRIPTION: {
        id: 'TR_APPROVE_DESCRIPTION',
        defaultMessage: 'Review details to approve token spending.',
    },
    TR_REVOKE_TITLE: {
        id: 'TR_REVOKE_TITLE',
        defaultMessage: 'Token revocation',
    },
    TR_REVOKE_DESCRIPTION: {
        id: 'TR_REVOKE_DESCRIPTION',
        defaultMessage: 'Review details to revoke token approval.',
    },
    TR_REVOKE_DATA_TITLE: {
        id: 'TR_REVOKE_DATA_TITLE',
        defaultMessage: 'Revoke',
    },
    TR_APPROVE_DATA_TITLE: {
        id: 'TR_APPROVE_DATA_TITLE',
        defaultMessage: 'Approve',
    },
    TR_APPROVE_AMOUNT_UNLIMITED: {
        id: 'TR_APPROVE_AMOUNT_UNLIMITED',
        defaultMessage: 'Unlimited',
    },
    TR_APPROVE_AMOUNT_TITLE: {
        id: 'TR_APPROVE_AMOUNT_TITLE',
        defaultMessage: 'Amount allowance',
    },
    TR_REVOKE_AMOUNT_TITLE: {
        id: 'TR_REVOKE_AMOUNT_TITLE',
        defaultMessage: 'Token',
    },
    TR_CHAIN: {
        id: 'TR_CHAIN',
        defaultMessage: 'Chain',
    },
    TR_CONTRACT_REVOKE_TITLE: {
        id: 'TR_CONTRACT_REVOKE_TITLE',
        defaultMessage: 'Revoke approval from',
    },
    TR_CONTRACT_APPROVE_TITLE: {
        id: 'TR_CONTRACT_APPROVE_TITLE',
        defaultMessage: 'Approve to',
    },
    TR_CONNECT_POPUP_SUCCESS: {
        id: 'TR_CONNECT_POPUP_SUCCESS',
        defaultMessage: '{appName} request successful',
    },
    TR_CONNECT_EXPORT_ACCOUNTS: {
        id: 'TR_CONNECT_EXPORT_ACCOUNTS',
        defaultMessage: 'Export accounts',
    },
    TR_CONNECT_EXPORT_ACCOUNTS_DESCRIPTION: {
        id: 'TR_CONNECT_EXPORT_ACCOUNTS_DESCRIPTION',
        defaultMessage:
            'The following accounts from {passphraseWalletLabel} on {deviceLabel} will be shared with {thirdParty}. Your private keys stay secure and are never exposed.',
    },
    TR_CONNECT_SELECT_ACCOUNT: {
        id: 'TR_CONNECT_SELECT_ACCOUNT',
        defaultMessage: 'Select account',
    },
    TR_CONNECT_SELECT_ACCOUNT_DESCRIPTION: {
        id: 'TR_CONNECT_SELECT_ACCOUNT_DESCRIPTION',
        defaultMessage:
            'Only the accounts you select are shared. Verify an address on your Trezor to confirm it before connecting.',
    },
    TR_CONNECT_SELECT_ACCOUNT_PICK_ACCOUNT_DESCRIPTION: {
        id: 'TR_CONNECT_SELECT_ACCOUNT_PICK_ACCOUNT_DESCRIPTION',
        defaultMessage: 'Choose an account to pick an address from.',
    },
    TR_CONNECT_SELECT_ACCOUNT_CONFIRM: {
        id: 'TR_CONNECT_SELECT_ACCOUNT_CONFIRM',
        defaultMessage: 'Connect',
    },
    TR_CONNECT_SELECT_ACCOUNT_LABEL: {
        id: 'TR_CONNECT_SELECT_ACCOUNT_LABEL',
        defaultMessage: 'Account #{index}',
    },
    TR_CONNECT_SELECT_ACCOUNT_ADDRESS_LABEL: {
        id: 'TR_CONNECT_SELECT_ACCOUNT_ADDRESS_LABEL',
        defaultMessage: 'Address #{index}',
    },
    TR_CONNECT_SELECT_ACCOUNT_SELECTED: {
        id: 'TR_CONNECT_SELECT_ACCOUNT_SELECTED',
        defaultMessage: '{count} selected',
    },
    TR_CONNECT_SELECT_ACCOUNT_EXPORTED: {
        id: 'TR_CONNECT_SELECT_ACCOUNT_EXPORTED',
        defaultMessage: 'Accounts shared',
    },
    TR_CONNECT_SELECT_ACCOUNT_EXPORTED_DESCRIPTION: {
        id: 'TR_CONNECT_SELECT_ACCOUNT_EXPORTED_DESCRIPTION',
        defaultMessage:
            'You can verify the shared addresses on your Trezor to make sure they are correct.',
    },
    TR_DYK_TITLE: {
        id: 'TR_DYK_TITLE',
        defaultMessage: 'Did you know?',
    },
    TR_DYK_ITEM_1: {
        id: 'TR_DYK_ITEM_1',
        defaultMessage:
            'Born in Prague and created by SatoshiLabs, Trezor continues to stand proudly independent.',
    },
    TR_DYK_ITEM_2: {
        id: 'TR_DYK_ITEM_2',
        defaultMessage:
            "In 2014, Trezor introduced the world's first hardware wallet, the Trezor Model One.",
    },
    TR_DYK_ITEM_3: {
        id: 'TR_DYK_ITEM_3',
        defaultMessage:
            'Trezor began as a side project in 2011, created by its founders, Stick and Slush.',
    },
    TR_DYK_ITEM_4: {
        id: 'TR_DYK_ITEM_4',
        defaultMessage:
            'Trezor, which means "vault" in Czech, is designed with security at its core.',
    },
    TR_DYK_ITEM_5: {
        id: 'TR_DYK_ITEM_5',
        defaultMessage:
            "Trezor's hardware and firmware are completely open-source, giving you full transparency and control.",
    },
    TR_DYK_ITEM_6: {
        id: 'TR_DYK_ITEM_6',
        defaultMessage: "Trezor's initial prototypes were created on Raspberry Pi boards.",
    },
    TR_DYK_ITEM_7: {
        id: 'TR_DYK_ITEM_7',
        defaultMessage:
            'Trezor played a key role in shaping industry wallet standards, including BIP-39 and BIP-44.',
    },
    TR_DYK_ITEM_8: {
        id: 'TR_DYK_ITEM_8',
        defaultMessage:
            'Trezor co-founder Marek "Slush" Palatinus launched the first Bitcoin mining pool.',
    },
    TR_DYK_ITEM_9: {
        id: 'TR_DYK_ITEM_9',
        defaultMessage:
            'Since 2023, Trezor has taken direct control of its chip supply chain to enhance security.',
    },
    TR_DYK_ITEM_10: {
        id: 'TR_DYK_ITEM_10',
        defaultMessage: 'Trezor has earned the trust of users in over 150 countries worldwide.',
    },
    TR_JUST_INSTALL: {
        id: 'TR_JUST_INSTALL',
        defaultMessage: 'Install',
    },
    TR_DYK_ITEM_11: {
        id: 'TR_DYK_ITEM_11',
        defaultMessage:
            'In January 2025, Trezor introduced the Trezor Safe 5 Freedom Edition, a limited release of just 2,100 devices.',
    },
    TR_FIRMWARE_UPDATE_TIME_WARNING: {
        id: 'TR_FIRMWARE_UPDATE_TIME_WARNING',
        defaultMessage: 'This firmware update may take some time to complete.',
    },
    TR_FIRMWARE_DONT_CLOSE_APP: {
        id: 'TR_FIRMWARE_DONT_CLOSE_APP',
        defaultMessage:
            '<highlight>Keep the app open</highlight> while installing—closing it may corrupt the firmware.',
    },
    TR_PUBLIC_KEY: {
        id: 'TR_PUBLIC_KEY',
        defaultMessage: 'Public key',
    },
    TR_PUBLIC_KEY_RAW: {
        id: 'TR_PUBLIC_KEY_RAW',
        defaultMessage: 'Raw key (default)',
    },
    TR_PUBLIC_KEY_COSE: {
        id: 'TR_PUBLIC_KEY_COSE',
        defaultMessage: 'COSE (CIP-30)',
    },
    TR_CONFIRM_BLUETOOTH_PAIRING: {
        id: 'TR_CONFIRM_BLUETOOTH_PAIRING',
        defaultMessage: 'Make sure the pairing code on your Trezor matches.',
    },
    TR_FIND_PLACEHOLDER: {
        id: 'TR_FIND_PLACEHOLDER',
        defaultMessage: 'Find in page',
    },
    TR_FIND_NEXT: {
        id: 'TR_FIND_NEXT',
        defaultMessage: 'Next',
    },
    TR_FIND_PREV: {
        id: 'TR_FIND_PREV',
        defaultMessage: 'Previous',
    },
    TR_FIND_CLOSE: {
        id: 'TR_FIND_CLOSE',
        defaultMessage: 'Close search bar',
    },
    TR_FIND_NOT_FOUND: {
        id: 'TR_FIND_NOT_FOUND',
        defaultMessage: 'Not found',
    },
    TR_THP_LOADING: {
        id: 'TR_THP_LOADING',
        defaultMessage: 'Securing connection...',
    },
    TR_SEND_MIN_ADA_AMOUNT: {
        id: 'TR_SEND_MIN_ADA_AMOUNT',
        defaultMessage: 'Not enough {networkDisplaySymbol} for this transaction.',
    },
    TR_SEND_MIN_ADA_AMOUNT_TITLE: {
        id: 'TR_SEND_MIN_ADA_AMOUNT_TITLE',
        defaultMessage: 'Minimum {networkDisplaySymbol}',
    },
    TR_SEND_MIN_ADA_AMOUNT_TOOLTIP: {
        id: 'TR_SEND_MIN_ADA_AMOUNT_TOOLTIP',
        defaultMessage:
            'Transactions with tokens need a minimum of {networkDisplaySymbol}, based on how many token types they include.',
    },
    TR_PUBLIC_KEYS: {
        id: 'TR_PUBLIC_KEYS',
        defaultMessage: 'Public keys',
    },
    TR_ERROR_LOADING_TOKENS: {
        id: 'TR_ERROR_LOADING_TOKENS',
        defaultMessage: 'Failed to load tokens',
    },
    TR_LOCAL_NETWORK_ACCESS_PERMISSION_WARNING: {
        id: 'TR_LOCAL_NETWORK_ACCESS_PERMISSION_WARNING',
        defaultMessage:
            'To use all features of Trezor Suite for web, enable local network access in your browser settings.',
    },
    TR_REINSTALL: {
        id: 'TR_REINSTALL',
        defaultMessage: 'Reinstall',
    },
    TR_ASSET_PICKER_SEARCH_PLACEHOLDER: {
        id: 'TR_ASSET_PICKER_SEARCH_PLACEHOLDER',
        defaultMessage: 'Search coin or token',
    },
    TR_ASSET_PICKER_SEARCH_NO_RESULTS: {
        id: 'TR_ASSET_PICKER_SEARCH_NO_RESULTS',
        defaultMessage: 'No asset found',
    },
    TR_ASSET_PICKER_SEARCH_NO_RESULTS_DESCRIPTION: {
        id: 'TR_ASSET_PICKER_SEARCH_NO_RESULTS_DESCRIPTION',
        defaultMessage: 'Check the spelling or browse the list to select an asset.',
    },
    TR_HIDDEN_TOKENS: {
        id: 'TR_HIDDEN_TOKENS',
        defaultMessage: 'Hidden tokens',
    },
    TR_HIDDEN_TOKEN_WITHOUT_FIAT: {
        id: 'TR_HIDDEN_TOKEN_WITHOUT_FIAT',
        defaultMessage: 'No trading pair',
    },
    TR_ASSET_PICKER_LOW_BALANCE: {
        id: 'TR_ASSET_PICKER_LOW_BALANCE',
        defaultMessage: 'Low balance',
    },
    TR_ASSET_PICKER_NON_TRADABLE: {
        id: 'TR_ASSET_PICKER_NON_TRADABLE',
        defaultMessage: 'Non-tradable',
    },
    TR_FEATURE_FEEDBACK_MODAL_HEADING: {
        id: 'TR_FEATURE_FEEDBACK_MODAL_HEADING',
        defaultMessage: 'Rate your {feature} experience',
    },
    TR_FEATURE_FEEDBACK_CARD_HEADING: {
        id: 'TR_FEATURE_FEEDBACK_CARD_HEADING',
        defaultMessage: 'Rate your {feature} experience',
    },
    TR_FEATURE_FEEDBACK_CARD_DESCRIPTION: {
        id: 'TR_FEATURE_FEEDBACK_CARD_DESCRIPTION',
        defaultMessage: "Tell us what's working and what's not—we read every reply.",
    },
    TR_FEATURE_FEEDBACK_MODAL_DESCRIPTION: {
        id: 'TR_FEATURE_FEEDBACK_MODAL_DESCRIPTION',
        defaultMessage: "Tell us what's working and what's not—we read every reply.",
    },
    TR_FEATURE_FEEDBACK_MODAL_SUBMIT: {
        id: 'TR_FEATURE_FEEDBACK_MODAL_SUBMIT',
        defaultMessage: 'Submit',
    },
    TR_FEATURE_FEEDBACK_CARD_RATE_BUTTON: {
        id: 'TR_FEATURE_FEEDBACK_CARD_RATE_BUTTON',
        defaultMessage: 'Share feedback',
    },
    TR_EARN_YIELD_CLAIM: {
        id: 'TR_EARN_YIELD_CLAIM',
        defaultMessage: 'Claim',
    },
    TR_EARN_YIELD_CLAIM_REWARDS: {
        id: 'TR_EARN_YIELD_CLAIM_REWARDS',
        defaultMessage: 'Claim rewards',
    },
    TR_EARN_YIELD_CLAIM_REWARDS_HEADER: {
        id: 'TR_EARN_YIELD_CLAIM_REWARDS_HEADER',
        defaultMessage: 'Claim Rewards',
    },
    TR_EARN_YIELD_CLAIM_MODAL_TITLE: {
        id: 'TR_EARN_YIELD_CLAIM_MODAL_TITLE',
        defaultMessage: 'Bonus rewards to claim',
    },
    TR_EARN_YIELD_CLAIM_MODAL_SUBTITLE: {
        id: 'TR_EARN_YIELD_CLAIM_MODAL_SUBTITLE',
        defaultMessage: 'Select an account to claim bonus rewards.',
    },
    MEMO: {
        id: 'MEMO',
        defaultMessage: 'Memo',
    },
    MEMO_SWITCH: {
        id: 'MEMO_SWITCH',
        defaultMessage: 'Add memo',
    },
    KILLSWITCH_SCREEN_DEFAULT_TITLE: {
        id: 'KILLSWITCH_SCREEN_DEFAULT_TITLE',
        defaultMessage: 'Update required',
    },
    KILLSWITCH_SCREEN_DEFAULT_CONTENT: {
        id: 'KILLSWITCH_SCREEN_DEFAULT_CONTENT',
        defaultMessage: 'Update to continue using Trezor Suite. Your funds are secure.',
    },
} as const);
