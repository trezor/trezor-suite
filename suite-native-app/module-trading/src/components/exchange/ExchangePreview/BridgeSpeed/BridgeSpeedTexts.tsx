import { type ExchangeBridgeSpeed } from 'invity-api';

import { Translation } from '@suite-native/intl';
import { exhaustive } from '@trezor/type-utils';

type BridgeSpeedTitleProps = {
    speed: ExchangeBridgeSpeed;
};

export const BridgeSpeedTitle = ({ speed }: BridgeSpeedTitleProps) => {
    switch (speed) {
        case 'fast':
            return <Translation id="moduleTrading.bridgeSpeed.fast.title" />;
        case 'standard':
            return <Translation id="moduleTrading.bridgeSpeed.standard.title" />;
        default:
            return exhaustive(speed);
    }
};

type BridgeSpeedDescriptionProps = {
    speed: ExchangeBridgeSpeed;
    coinSymbol: string | undefined;
};

export const BridgeSpeedDescription = ({ speed, coinSymbol }: BridgeSpeedDescriptionProps) => {
    switch (speed) {
        case 'fast':
            return (
                <Translation
                    id="moduleTrading.bridgeSpeed.fast.description"
                    values={{ symbol: coinSymbol }}
                />
            );
        case 'standard':
            return (
                <Translation
                    id="moduleTrading.bridgeSpeed.standard.description"
                    values={{ symbol: coinSymbol }}
                />
            );
        default:
            return exhaustive(speed);
    }
};
