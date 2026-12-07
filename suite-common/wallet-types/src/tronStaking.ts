import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

export const supportedTronNetworkSymbols = [
    asNetworkSymbol('trx'),
] as const satisfies NetworkSymbol[];

export type SupportedTronNetworkSymbols = (typeof supportedTronNetworkSymbols)[number];

export const TRON_RESOURCE_TYPES = ['bandwidth', 'energy'] as const;

export type TronResourceType = (typeof TRON_RESOURCE_TYPES)[number];
