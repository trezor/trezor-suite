import { createContext, useContext } from 'react';

import { type DeviceKey } from '@suite-common/suite-types';
import {
    type TradingType,
    type TradingUseDetailOutputProps,
    type TradingUseDetailPropsWithoutAccount,
    useTradingDetail as useTradingDetailCommon,
} from '@suite-common/trading';
import { throwError } from '@trezor/utils';

import { useServerEnvironment } from '#src/hooks/wallet/trading/useServerEnviroment';
import { useTradingWatchTrade } from '#src/hooks/wallet/trading/useTradingWatchTrade';
import type { TradingDetailContextValues } from '#src/types/trading/tradingDetail';

import { useTradingFormAccount } from './form/useTradingFormAccount';

/**
 * Suite-specific wrapper around the common useTradingDetail hook
 * Adds platform-specific functionality like server environment setup and trade watching
 */
export const useTradingDetail = <T extends TradingType>(
    props: TradingUseDetailPropsWithoutAccount & { tradeType: T; deviceKey: DeviceKey | undefined },
): TradingUseDetailOutputProps<T> => {
    const { tradeType, deviceKey } = props;
    const { account } = useTradingFormAccount(tradeType, deviceKey);

    const result = useTradingDetailCommon<T>({ tradeType });

    // Setup server environment from suite settings
    useServerEnvironment();

    // Watch for trade updates
    useTradingWatchTrade({ account, trade: result.trade });

    return { ...result, account };
};

export const TradingDetailContext = createContext<TradingDetailContextValues<any> | null>(null);
TradingDetailContext.displayName = 'TradingDetailContext';

export const useTradingDetailContext = <T extends TradingType>() =>
    useContext<TradingDetailContextValues<T> | null>(TradingDetailContext) ??
    throwError('TradingDetailContext used without Context');
