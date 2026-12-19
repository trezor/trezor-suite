import type { TradingTradeInfoMapProps, TradingType } from '@suite-common/trading';
import type { Account } from '@suite-common/wallet-types';

import { type TradingTradeMapProps } from '#src/types/trading/trading';

export type TradingDetailContextValues<T extends TradingType> = {
    account: Account | undefined;
    trade: TradingTradeMapProps[T] | undefined;
    info?: TradingTradeInfoMapProps[T] | undefined;
};
