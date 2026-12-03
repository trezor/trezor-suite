import { type TradingBridgeSpeed } from '@suite-common/trading';
import { type IconName } from '@suite-native/icons';
import { type TxKeyPath } from '@suite-native/intl';

type BridgeSpeedOptionConfig = {
    icon: IconName;
    titleId: TxKeyPath;
    descriptionId: TxKeyPath;
};

export const BRIDGE_SPEED_OPTION_CONFIGS = {
    fast: {
        icon: 'lightning',
        titleId: 'moduleTrading.bridgeSpeed.fast.title',
        descriptionId: 'moduleTrading.bridgeSpeed.fast.description',
    },
    standard: {
        icon: 'timer',
        titleId: 'moduleTrading.bridgeSpeed.standard.title',
        descriptionId: 'moduleTrading.bridgeSpeed.standard.description',
    },
} as const satisfies Record<TradingBridgeSpeed, BridgeSpeedOptionConfig>;
