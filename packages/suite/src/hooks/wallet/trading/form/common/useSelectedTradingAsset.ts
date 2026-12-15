import { type DeviceKey } from '@suite-common/suite-types';
import { type TradingType, selectSelectedTradingAsset } from '@suite-common/trading';

import { useSelector } from '#src/hooks/suite/useSelector';

export const useSelectedTradingAsset = (
    tradingType: TradingType,
    deviceKey: DeviceKey | undefined,
) => useSelector(state => selectSelectedTradingAsset(state, tradingType, deviceKey));
