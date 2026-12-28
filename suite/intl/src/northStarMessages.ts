import { defineMessages } from 'react-intl';

/**
 * Strings of the North Star layout (proof of concept), kept apart from the main messages so the
 * experiment can be removed in one piece.
 */
export const northStarMessages = defineMessages({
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
    TR_NS_RECEIVE_OTHER_NETWORKS: {
        id: 'TR_NS_RECEIVE_OTHER_NETWORKS',
        defaultMessage: 'Other networks',
    },
    TR_NS_RECEIVE_SEARCH: {
        id: 'TR_NS_RECEIVE_SEARCH',
        defaultMessage: 'Search assets and networks',
    },
    TR_NS_RECEIVE_CONFIRM_HEADING: {
        id: 'TR_NS_RECEIVE_CONFIRM_HEADING',
        defaultMessage: 'Receive {symbol} on {network}',
    },
    TR_NS_RECEIVE_ONLY_THIS_NETWORK: {
        id: 'TR_NS_RECEIVE_ONLY_THIS_NETWORK',
        defaultMessage:
            'You will get an address on {network}. Only send {symbol} on {network} to it. {symbol} sent on another network will not arrive here.',
    },
    TR_NS_RECEIVE_ALSO_ON: {
        id: 'TR_NS_RECEIVE_ALSO_ON',
        defaultMessage:
            'You also hold {symbol} on {networks}. Those are separate balances with their own addresses.',
    },
    TR_NS_RECEIVE_ADDRESS_TYPE: {
        id: 'TR_NS_RECEIVE_ADDRESS_TYPE',
        defaultMessage: 'The address will be a {type} address.',
    },
    TR_NS_RECEIVE_TRUSTLINE_MISSING: {
        id: 'TR_NS_RECEIVE_TRUSTLINE_MISSING',
        defaultMessage:
            '{symbol} has to be added to this account on {network} before it can arrive. Add it first, then come back for the address.',
    },
    TR_NS_RECEIVE_ACTIVATION_MINIMUM: {
        id: 'TR_NS_RECEIVE_ACTIVATION_MINIMUM',
        defaultMessage:
            'This is the first payment to this account on {network}. It has to be at least {amount} {symbol}, or it will fail.',
    },
    TR_NS_RECEIVE_SHOW_ADDRESS: {
        id: 'TR_NS_RECEIVE_SHOW_ADDRESS',
        defaultMessage: 'Show address',
    },
    TR_NS_RECEIVE_ADD_NETWORK_HEADING: {
        id: 'TR_NS_RECEIVE_ADD_NETWORK_HEADING',
        defaultMessage: 'Add {network} to {account}',
    },
    TR_NS_RECEIVE_ADD_NETWORK_TEXT: {
        id: 'TR_NS_RECEIVE_ADD_NETWORK_TEXT',
        defaultMessage:
            '{account} has no {network} address yet. The network is added with your Trezor connected, and then you can receive on it.',
    },
    TR_NS_RECEIVE_CONNECT_TREZOR: {
        id: 'TR_NS_RECEIVE_CONNECT_TREZOR',
        defaultMessage: 'Connect your Trezor to add this network.',
    },
    TR_NS_RECEIVE_ADD_NETWORK: {
        id: 'TR_NS_RECEIVE_ADD_NETWORK',
        defaultMessage: 'Add network',
    },
    TR_NS_RECEIVE_NO_MATCH: {
        id: 'TR_NS_RECEIVE_NO_MATCH',
        defaultMessage: 'No asset or network matches.',
    },
    TR_NS_GUIDE_MOVE: {
        id: 'TR_NS_GUIDE_MOVE',
        defaultMessage: 'Move from another account',
    },
    TR_NS_GUIDE_MOVE_REASON: {
        id: 'TR_NS_GUIDE_MOVE_REASON',
        defaultMessage: 'Bring over something you already hold. It costs one network fee.',
    },
    TR_NS_GUIDE_RECEIVE: {
        id: 'TR_NS_GUIDE_RECEIVE',
        defaultMessage: 'Receive from outside',
    },
    TR_NS_GUIDE_RECEIVE_REASON: {
        id: 'TR_NS_GUIDE_RECEIVE_REASON',
        defaultMessage: 'Show an address to get paid or to deposit from an exchange.',
    },
    TR_NS_GUIDE_BUY_REASON: {
        id: 'TR_NS_GUIDE_BUY_REASON',
        defaultMessage: 'Buy crypto straight into this account.',
    },
    TR_NS_CMD_MOVE: {
        id: 'TR_NS_CMD_MOVE',
        defaultMessage: 'Move {asset} between your accounts',
    },
    TR_NS_CMD_MOVE_TO: {
        id: 'TR_NS_CMD_MOVE_TO',
        defaultMessage: 'Move {asset} to {account}',
    },
    TR_NS_CMD_SEND: {
        id: 'TR_NS_CMD_SEND',
        defaultMessage: 'Send {asset}',
    },
    TR_NS_CMD_RECEIVE: {
        id: 'TR_NS_CMD_RECEIVE',
        defaultMessage: 'Receive {asset}',
    },
    TR_NS_CMD_RECEIVE_IN: {
        id: 'TR_NS_CMD_RECEIVE_IN',
        defaultMessage: 'Receive {asset} in {account}',
    },
    TR_NS_CMD_RECEIVE_IN_ACCOUNT: {
        id: 'TR_NS_CMD_RECEIVE_IN_ACCOUNT',
        defaultMessage: 'Receive in {account}',
    },
    TR_NS_CMD_SEND_TO_ADDRESS: {
        id: 'TR_NS_CMD_SEND_TO_ADDRESS',
        defaultMessage: 'Send to this address on {network}',
    },
    TR_NS_MOVE: {
        id: 'TR_NS_MOVE',
        defaultMessage: 'Move',
    },
    TR_NS_MOVE_TITLE: {
        id: 'TR_NS_MOVE_TITLE',
        defaultMessage: 'Move between your accounts',
    },
    TR_NS_MOVE_FROM: {
        id: 'TR_NS_MOVE_FROM',
        defaultMessage: 'From',
    },
    TR_NS_MOVE_TO: {
        id: 'TR_NS_MOVE_TO',
        defaultMessage: 'To',
    },
    TR_NS_MOVE_ASSET: {
        id: 'TR_NS_MOVE_ASSET',
        defaultMessage: 'Asset',
    },
    TR_NS_MOVE_AMOUNT: {
        id: 'TR_NS_MOVE_AMOUNT',
        defaultMessage: 'Amount (optional)',
    },
    TR_NS_MOVE_ADDRESS_TYPE: {
        id: 'TR_NS_MOVE_ADDRESS_TYPE',
        defaultMessage: 'From address type',
    },
    TR_NS_MOVE_CONTINUE: {
        id: 'TR_NS_MOVE_CONTINUE',
        defaultMessage: 'Continue',
    },
    TR_NS_MOVE_FEE_NOTE: {
        id: 'TR_NS_MOVE_FEE_NOTE',
        defaultMessage:
            'A move is a regular {network} transaction, so it has a network fee. The fee you see next is an estimate. Your Trezor shows the final one.',
    },
    TR_NS_MOVE_BLOCKED_NETWORK_MISSING: {
        id: 'TR_NS_MOVE_BLOCKED_NETWORK_MISSING',
        defaultMessage:
            '{account} has no {network} yet. Add it first. Your Trezor needs to be connected.',
    },
    TR_NS_MOVE_ADD_NETWORK: {
        id: 'TR_NS_MOVE_ADD_NETWORK',
        defaultMessage: 'Add {network} to {account}',
    },
    TR_NS_MOVE_BLOCKED_NO_FEE_COIN: {
        id: 'TR_NS_MOVE_BLOCKED_NO_FEE_COIN',
        defaultMessage:
            '{account} has no {coin} to pay the network fee. Add some {coin} to it first.',
    },
    TR_NS_MOVE_BLOCKED_MINIMUM: {
        id: 'TR_NS_MOVE_BLOCKED_MINIMUM',
        defaultMessage:
            'The first move to {account} on {network} must be at least {minimum} {coin}, or the transaction fails.',
    },
    TR_NS_MOVE_BLOCKED_TRUSTLINE: {
        id: 'TR_NS_MOVE_BLOCKED_TRUSTLINE',
        defaultMessage:
            "{account} can't receive this asset yet. On Stellar, an account has to add an asset before it can hold it.",
    },
    TR_NS_MOVE_BLOCKED_NOTHING: {
        id: 'TR_NS_MOVE_BLOCKED_NOTHING',
        defaultMessage: 'There is nothing to move from {account}.',
    },
    TR_NS_MOVE_BLOCKED_AMOUNT: {
        id: 'TR_NS_MOVE_BLOCKED_AMOUNT',
        defaultMessage: 'That is more than {account} can move right now.',
    },
    TR_NS_MOVE_WARNING_FIRST_TOKEN: {
        id: 'TR_NS_MOVE_WARNING_FIRST_TOKEN',
        defaultMessage: 'The first move of this token to {account} costs more than later ones.',
    },
    TR_NS_MOVE_WARNING_CARRIES_COIN: {
        id: 'TR_NS_MOVE_WARNING_CARRIES_COIN',
        defaultMessage: 'A little ADA moves along with the token. Cardano requires it.',
    },
    TR_NS_MOVE_WARNING_MINIMUM: {
        id: 'TR_NS_MOVE_WARNING_MINIMUM',
        defaultMessage:
            'This is the first {network} transaction to {account}. Move at least {minimum} {coin}.',
    },
    TR_NS_MOVE_WARNING_INSCRIPTIONS: {
        id: 'TR_NS_MOVE_WARNING_INSCRIPTIONS',
        defaultMessage:
            "If this account holds Ordinals or Runes, moving bitcoin can spend them. Suite can't tell them apart.",
    },
    TR_NS_MOVE_WARNING_TRANSFER_FEE: {
        id: 'TR_NS_MOVE_WARNING_TRANSFER_FEE',
        defaultMessage:
            'This token can charge its own transfer fee, so less may arrive than you send.',
    },
    TR_NS_MIGRATION_TITLE: {
        id: 'TR_NS_MIGRATION_TITLE',
        defaultMessage: 'Your accounts, grouped',
    },
    TR_NS_MIGRATION_DESCRIPTION: {
        id: 'TR_NS_MIGRATION_DESCRIPTION',
        defaultMessage:
            'Accounts with the same number on every network now show as one account. Nothing moved: your coins are on the same addresses as before.',
    },
    TR_NS_MIGRATION_FOOTNOTE: {
        id: 'TR_NS_MIGRATION_FOOTNOTE',
        defaultMessage:
            'You can rename an account, or change its icon and colour, in Account details.',
    },
    TR_NS_MIGRATION_CONFIRM: {
        id: 'TR_NS_MIGRATION_CONFIRM',
        defaultMessage: 'Got it',
    },
    TR_NS_MIGRATION_EMPTY_ACCOUNT: {
        id: 'TR_NS_MIGRATION_EMPTY_ACCOUNT',
        defaultMessage: 'No networks yet',
    },
    TR_NS_ALLOCATION: {
        id: 'TR_NS_ALLOCATION',
        defaultMessage: 'Allocation',
    },
    TR_NS_ALLOCATION_OTHER: {
        id: 'TR_NS_ALLOCATION_OTHER',
        defaultMessage: 'Other',
    },
    TR_NS_ALLOCATION_CONCENTRATION: {
        id: 'TR_NS_ALLOCATION_CONCENTRATION',
        defaultMessage: '{percent}% of this account is {asset}.',
    },
    TR_NS_ALLOCATION_STABLECOINS: {
        id: 'TR_NS_ALLOCATION_STABLECOINS',
        defaultMessage: '{percent}% of this account is held in stablecoins.',
    },
    TR_NS_ALLOCATION_UNPRICED: {
        id: 'TR_NS_ALLOCATION_UNPRICED',
        defaultMessage:
            '{count, plural, one {# asset has no price, so it is not in the total.} other {# assets have no price, so they are not in the total.}}',
    },
    TR_NS_TX_LABEL_MOVED: {
        id: 'TR_NS_TX_LABEL_MOVED',
        defaultMessage: 'Moved',
    },
    TR_NS_TX_LABEL_MOVING: {
        id: 'TR_NS_TX_LABEL_MOVING',
        defaultMessage: 'Moving',
    },
    TR_NS_SORT_BY: {
        id: 'TR_NS_SORT_BY',
        defaultMessage: 'Sort by',
    },
    TR_NS_SORT_VALUE: {
        id: 'TR_NS_SORT_VALUE',
        defaultMessage: 'Value',
    },
    TR_NS_UNDO: {
        id: 'TR_NS_UNDO',
        defaultMessage: 'Undo',
    },
    TR_NS_NETWORK_HIDDEN_TOAST: {
        id: 'TR_NS_NETWORK_HIDDEN_TOAST',
        defaultMessage: 'Network hidden',
    },
    TR_NS_ICON_WALLET: {
        id: 'TR_NS_ICON_WALLET',
        defaultMessage: 'Wallet',
    },
    TR_NS_ICON_PIGGY_BANK: {
        id: 'TR_NS_ICON_PIGGY_BANK',
        defaultMessage: 'Piggy bank',
    },
    TR_NS_ICON_CHART: {
        id: 'TR_NS_ICON_CHART',
        defaultMessage: 'Chart',
    },
    TR_NS_ICON_BRIEFCASE: {
        id: 'TR_NS_ICON_BRIEFCASE',
        defaultMessage: 'Briefcase',
    },
    TR_NS_ICON_HOUSE: {
        id: 'TR_NS_ICON_HOUSE',
        defaultMessage: 'House',
    },
    TR_NS_ICON_GIFT: {
        id: 'TR_NS_ICON_GIFT',
        defaultMessage: 'Gift',
    },
    TR_NS_ICON_STAR: {
        id: 'TR_NS_ICON_STAR',
        defaultMessage: 'Star',
    },
    TR_NS_ICON_LOCK: {
        id: 'TR_NS_ICON_LOCK',
        defaultMessage: 'Lock',
    },
    TR_NS_COLOUR_GREEN: {
        id: 'TR_NS_COLOUR_GREEN',
        defaultMessage: 'Green',
    },
    TR_NS_COLOUR_BLUE: {
        id: 'TR_NS_COLOUR_BLUE',
        defaultMessage: 'Blue',
    },
    TR_NS_COLOUR_PURPLE: {
        id: 'TR_NS_COLOUR_PURPLE',
        defaultMessage: 'Purple',
    },
    TR_NS_COLOUR_ORANGE: {
        id: 'TR_NS_COLOUR_ORANGE',
        defaultMessage: 'Orange',
    },
    TR_NS_COLOUR_PINK: {
        id: 'TR_NS_COLOUR_PINK',
        defaultMessage: 'Pink',
    },
    TR_NS_COLOUR_TEAL: {
        id: 'TR_NS_COLOUR_TEAL',
        defaultMessage: 'Teal',
    },
    TR_NS_COLOUR_OLIVE: {
        id: 'TR_NS_COLOUR_OLIVE',
        defaultMessage: 'Olive',
    },
    TR_NS_COLOUR_GREY: {
        id: 'TR_NS_COLOUR_GREY',
        defaultMessage: 'Grey',
    },
    TR_NS_MIGRATION_MADE_OF: {
        id: 'TR_NS_MIGRATION_MADE_OF',
        defaultMessage: '{account} is made up of',
    },
    TR_NS_THIS_MONTH: {
        id: 'TR_NS_THIS_MONTH',
        defaultMessage: 'This month',
    },
    TR_NS_MONTH_IN: {
        id: 'TR_NS_MONTH_IN',
        defaultMessage: 'In',
    },
    TR_NS_MONTH_OUT: {
        id: 'TR_NS_MONTH_OUT',
        defaultMessage: 'Out',
    },
    TR_NS_MONTH_MOVES_EXCLUDED: {
        id: 'TR_NS_MONTH_MOVES_EXCLUDED',
        defaultMessage: 'Moves between your accounts are not counted.',
    },
    TR_NS_MONTH_PARTIAL: {
        id: 'TR_NS_MONTH_PARTIAL',
        defaultMessage: 'From the transactions loaded so far.',
    },
    TR_NS_MONTH_UNPRICED: {
        id: 'TR_NS_MONTH_UNPRICED',
        defaultMessage: 'Assets without a price are not included.',
    },
    TR_NS_SEARCH_TRY: {
        id: 'TR_NS_SEARCH_TRY',
        defaultMessage: 'Try typing',
    },
    TR_NS_ACCOUNT_ACTIONS: {
        id: 'TR_NS_ACCOUNT_ACTIONS',
        defaultMessage: 'Actions for {name}',
    },
    TR_NS_MOVE_SENT_TOAST: {
        id: 'TR_NS_MOVE_SENT_TOAST',
        defaultMessage: 'Moving {amount} {symbol} to {account}',
    },
    TR_NS_STATUS_OFFLINE: {
        id: 'TR_NS_STATUS_OFFLINE',
        defaultMessage: "You're offline. Balances and prices may be out of date.",
    },
    TR_NS_STATUS_NETWORKS_DOWN: {
        id: 'TR_NS_STATUS_NETWORKS_DOWN',
        defaultMessage:
            "{count, plural, one {{networks} isn't responding. Its balances may be out of date.} other {{networks} aren't responding. Their balances may be out of date.}}",
    },
    TR_NS_STATUS_DISCOVERY_FAILED: {
        id: 'TR_NS_STATUS_DISCOVERY_FAILED',
        defaultMessage: "Some accounts couldn't be loaded, so what you see may be incomplete.",
    },
    TR_NS_STATUS_LOADING_ACCOUNTS: {
        id: 'TR_NS_STATUS_LOADING_ACCOUNTS',
        defaultMessage: 'Loading accounts…',
    },
    TR_NS_STATUS_UNPRICED_TOTAL: {
        id: 'TR_NS_STATUS_UNPRICED_TOTAL',
        defaultMessage: 'Assets without a price are not included in this total.',
    },
    TR_NS_STATUS_STALE_ASSET: {
        id: 'TR_NS_STATUS_STALE_ASSET',
        defaultMessage: "{network} isn't responding. This balance may be out of date.",
    },
    TR_NS_STATUS_REFRESH_OFFLINE: {
        id: 'TR_NS_STATUS_REFRESH_OFFLINE',
        defaultMessage: "You're offline. Refreshing works again once you're back online.",
    },
    TR_NS_NOT_IN_WALLET_ASSET: {
        id: 'TR_NS_NOT_IN_WALLET_ASSET',
        defaultMessage: "This asset isn't in this wallet.",
    },
    TR_NS_NOT_IN_WALLET_HINT: {
        id: 'TR_NS_NOT_IN_WALLET_HINT',
        defaultMessage: 'It may belong to another wallet, or its account may have been archived.',
    },
    TR_NS_BACK_TO_HOME: {
        id: 'TR_NS_BACK_TO_HOME',
        defaultMessage: 'Back to Home',
    },
    TR_NS_EMPTY_WALLET_TITLE: {
        id: 'TR_NS_EMPTY_WALLET_TITLE',
        defaultMessage: 'Your wallet is empty',
    },
    TR_NS_EMPTY_WALLET_TEXT: {
        id: 'TR_NS_EMPTY_WALLET_TEXT',
        defaultMessage:
            'Receive crypto from another wallet or an exchange, or buy some, to get started.',
    },
    TR_NS_DEVICE_UNAVAILABLE: {
        id: 'TR_NS_DEVICE_UNAVAILABLE',
        defaultMessage:
            "Your Trezor is connected but isn't ready for this wallet. Unplug it, plug it back in and unlock it.",
    },
    TR_NS_DEVICE_NONE: {
        id: 'TR_NS_DEVICE_NONE',
        defaultMessage: 'Connect and unlock your Trezor to continue.',
    },
    TR_NS_DEVICE_WAIT_DISCOVERY: {
        id: 'TR_NS_DEVICE_WAIT_DISCOVERY',
        defaultMessage:
            'Suite is still loading your accounts. You can add a network once that has finished.',
    },
    TR_NS_RECEIVE_DEVICE_NOTE: {
        id: 'TR_NS_RECEIVE_DEVICE_NOTE',
        defaultMessage:
            "Your Trezor isn't connected. You can still see the address, but you can't check it on your Trezor until you connect it.",
    },
    TR_NS_LIST_MAY_BE_INCOMPLETE: {
        id: 'TR_NS_LIST_MAY_BE_INCOMPLETE',
        defaultMessage: 'Suite is still loading your accounts, so this list may be incomplete.',
    },
    TR_NS_SEND_OFFLINE_WARNING: {
        id: 'TR_NS_SEND_OFFLINE_WARNING',
        defaultMessage:
            "You're offline. You can prepare the transaction, but it can't be sent until you're back online.",
    },
    TR_NS_SEND_NETWORK_DOWN_WARNING: {
        id: 'TR_NS_SEND_NETWORK_DOWN_WARNING',
        defaultMessage:
            "{network} isn't responding right now. You can prepare the transaction, but sending may fail until it responds again.",
    },
    TR_NS_NO_ACCOUNTS: {
        id: 'TR_NS_NO_ACCOUNTS',
        defaultMessage: 'There are no accounts in this wallet yet.',
    },
    TR_NS_SHOW_ALL_ASSETS: {
        id: 'TR_NS_SHOW_ALL_ASSETS',
        defaultMessage: 'Show all {count} assets',
    },
    TR_NS_EARLIER_ACCOUNT_FIRST: {
        id: 'TR_NS_EARLIER_ACCOUNT_FIRST',
        defaultMessage:
            '{network} has to be used in {account} first. On this network, an account can only be added once the one before it has received something.',
    },
    TR_NS_RECEIVE_IN_EARLIER_ACCOUNT: {
        id: 'TR_NS_RECEIVE_IN_EARLIER_ACCOUNT',
        defaultMessage: 'Receive {network} in {account}',
    },
} as const);
