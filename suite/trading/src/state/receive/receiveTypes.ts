import { type AccountKey } from '@suite-common/wallet-types';

export type TradingFormReceive =
    | { type: 'account'; accountKey: AccountKey; address?: string }
    | { type: 'external'; address: string; extraField?: string };

export type TradingFormExternalReceiveChange = Omit<
    Extract<TradingFormReceive, { type: 'external' }>,
    'type'
>;
