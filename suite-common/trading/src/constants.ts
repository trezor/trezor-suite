import { type CryptoId, type SellFiatFlowType } from 'invity-api';

import { type NetworkType } from '@suite-common/wallet-config';
import { type FeeLevelLabel } from '@suite-common/wallet-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getRandomAccountDescriptor } from './utils/apiKeyUtils';

export const TRADING_PREFIX = '@trading';
export const TRADING_EXTENDED_PREFIX = `${TRADING_PREFIX}-extended`;
export const TRADING_BUY_PREFIX = `${TRADING_PREFIX}-buy`;
export const TRADING_EXCHANGE_PREFIX = `${TRADING_PREFIX}-exchange`;
export const TRADING_SELL_PREFIX = `${TRADING_PREFIX}-sell`;

export const TRADING_THUNK_PREFIX = `${TRADING_PREFIX}/thunk`;
export const TRADING_BUY_THUNK_PREFIX = `${TRADING_BUY_PREFIX}/thunk`;
export const TRADING_EXCHANGE_THUNK_PREFIX = `${TRADING_EXCHANGE_PREFIX}/thunk`;
export const TRADING_SELL_THUNK_PREFIX = `${TRADING_SELL_PREFIX}/thunk`;

export const TRADING_FEE_LEVEL_PRIORITY: FeeLevelLabel[] = ['high', 'normal', 'low', 'economy'];

export const TRADING_DEFAULT_CRYPTO_CURRENCY = asNetworkSymbol('btc');
export const TRADING_EXCHANGE_DEFAULT_SEND_CRYPTO_ID =
    'ethereum--0xdac17f958d2ee523a2206206994597c13d831ec7' as CryptoId;
export const TRADING_DEFAULT_PAYMENT_METHOD = 'creditCard' as const;
export const TRADING_DEFAULT_SELL_FLOWS: SellFiatFlowType[] = ['BANK_ACCOUNT', 'PAYMENT_GATE'];
export const TRADING_SLIP24_SUPPORTED_NETWORK_TYPES: NetworkType[] = [
    'bitcoin',
    'ethereum',
    'solana',
    'ripple',
];

export const TRADING_SLIP24_MIN_FIRMWARE_VERSION = '2.12.5';
export const TRADING_SLIP24_SELL_MIN_FIRMWARE_VERSION = '2.13.0';

export const TRADING_EXCHANGE_RATE = 'rateType';
export const TRADING_EXCHANGE_RATE_FIXED = 'fixed';
export const TRADING_EXCHANGE_RATE_FLOATING = 'floating';

export const TRADING_EXCHANGE_FORM = 'exchangeType';
export const TRADING_EXCHANGE_FORM_CEX = 'CEX';
export const TRADING_EXCHANGE_FORM_DEX = 'DEX';

export const TRADING_FORM_OUTPUT_AMOUNT = 'outputs.0.amount';
export const TRADING_FORM_CRYPTO_TOKEN = 'outputs.0.token';
export const TRADING_FORM_OUTPUT_ADDRESS = 'outputs.0.address';
export const TRADING_FORM_OUTPUT_FIAT = 'outputs.0.fiat';
export const TRADING_FORM_OUTPUT_CURRENCY = 'outputs.0.currency';
export const TRADING_FORM_OUTPUT_MAX = 'setMaxOutputId';
export const TRADING_FORM_FEE_PER_UNIT = 'feePerUnit';

export const TRADING_FORM_FIAT_INPUT = 'fiatInput';
export const TRADING_FORM_FIAT_CURRENCY_SELECT = 'currencySelect';
export const TRADING_FORM_CRYPTO_INPUT = 'cryptoInput';
export const TRADING_FORM_CRYPTO_CURRENCY_SELECT = 'cryptoSelect';
export const TRADING_FORM_COUNTRY_SELECT = 'countrySelect';
export const TRADING_FORM_COUNTRY_SUBDIVISION_SELECT = 'countrySubdivisionSelect';
export const TRADING_FORM_PAYMENT_METHOD_SELECT = 'paymentMethod';
export const TRADING_FORM_PROVIDER_SELECT = 'provider';
export const TRADING_FORM_AMOUNT_IN_CRYPTO = 'amountInCrypto';
export const TRADING_FORM_AMOUNT_INPUT_SOURCE = 'amountInputSource';

export const TRADING_FORM_OUTPUT_AMOUNT_FIELDS = [
    TRADING_FORM_OUTPUT_AMOUNT,
    TRADING_FORM_OUTPUT_FIAT,
] as const;

export const TRADING_FORM_INPUT_AMOUNT_FIELDS = [
    TRADING_FORM_CRYPTO_INPUT,
    TRADING_FORM_FIAT_INPUT,
] as const;

export const TRADING_EXCHANGE_FROM_ADDRESS = 'fromAddress';

export const TRADING_BUY_RECEIVE_ADDRESS = 'receiveAddress';

export const TRADING_FORM_SEND_CRYPTO_CURRENCY_SELECT = 'sendCryptoSelect';
export const TRADING_FORM_RECEIVE_CRYPTO_CURRENCY_SELECT = 'receiveCryptoSelect';

export const TRADING_EXCHANGE_COMPARATOR_RATE_FILTER = 'exchangeComparatorRateFilter';
export const TRADING_EXCHANGE_COMPARATOR_RATE_FILTER_ALL = 'all';
export const TRADING_EXCHANGE_COMPARATOR_RATE_FILTER_FIXED_CEX = 'fixedCex';
export const TRADING_EXCHANGE_COMPARATOR_RATE_FILTER_FLOATING_CEX = 'floatingCex';
export const TRADING_EXCHANGE_COMPARATOR_RATE_FILTER_DEX = 'dex';

export const TRADING_EXCHANGE_COMPARATOR_KYC_FILTER = 'exchangeComparatorKycFilter';
export const TRADING_EXCHANGE_COMPARATOR_KYC_FILTER_ALL = 'all';
export const TRADING_EXCHANGE_COMPARATOR_KYC_FILTER_NO_KYC = 'noKyc';

export const TRADING_SETTINGS_MAX_SLIPPAGE_PERCENTAGE_DEFAULT = '1';
export const SLIPPAGE_MIN = '0.01';
export const SLIPPAGE_MAX = '50';
export const SLIPPAGE_PRESETS = ['0.1', '0.5', '1', '3'];
export const TRADE_API_RELOAD_DATA_AFTER_MS = 10 * 60 * 1000; // 10 minutes
export const TRADING_ANONYMOUS_ID = getRandomAccountDescriptor();
export const TRADE_API_RELOAD_QUOTES_AFTER_SECONDS = 30;

export const CRYPTO_PLATFORM_SEPARATOR = '--';
/**
 * Used for L2 networks (e.g. base, op)
 */
export const CONTRACT_ADDRESS_FOR_NATIVE_TOKEN = '0x0000000000000000000000000000000000000000';

export const TRADING_BRIDGE_SPEEDS = ['fast', 'standard'] as const;

export const TRADING_CATALOGS = ['info', 'buy', 'sell', 'exchange'] as const;

export type TradingCatalog = (typeof TRADING_CATALOGS)[number];
