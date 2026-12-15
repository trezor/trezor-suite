import { selectSelectedDeviceKey } from '@suite-common/device';
import { type TradingType, selectSelectedTradingAsset } from '@suite-common/trading';

import { useSelector } from '#src/hooks/suite/useSelector';

export const useSelectedTradingAsset = (tradingType: TradingType) =>
    useSelector(state =>
        selectSelectedTradingAsset(state, tradingType, selectSelectedDeviceKey(state)),
    );
