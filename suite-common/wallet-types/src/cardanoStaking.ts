import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

export type CardanoAction =
    'delegate' | 'withdrawal' | 'voteDelegate' | 'voteAbstain' | 'deregister';

export const supportedCardanoNetworkSymbols = [
    asNetworkSymbol('ada'),
] as const satisfies NetworkSymbol[];

export type SupportedCardanoNetworkSymbols = (typeof supportedCardanoNetworkSymbols)[number];
