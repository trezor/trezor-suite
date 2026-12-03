import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

export const supportedTronNetworkSymbols = [
    asNetworkSymbol('trx'),
] as const satisfies NetworkSymbol[];

export type SupportedTronNetworkSymbols = (typeof supportedTronNetworkSymbols)[number];

export { TRON_RESOURCE_TYPES, type TronResourceType } from '@trezor/network-tron-types';
