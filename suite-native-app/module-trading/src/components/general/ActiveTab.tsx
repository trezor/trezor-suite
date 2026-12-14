import { useSelector } from 'react-redux';

import { type DeviceKey } from '@suite-common/suite-types';
import { selectActiveTradingType } from '@suite-native/trading-state';
import { exhaustive } from '@trezor/type-utils';

import { BuyTab } from '../buy/BuyTab';
import { ConciergeTab } from '../concierge/ConciergeTab';
import { ExchangeTab } from '../exchange/ExchangeTab';
import { SellTab } from '../sell/SellTab';

type ActiveTabProps = {
    deviceKey: DeviceKey | undefined;
};

export const ActiveTab = ({ deviceKey }: ActiveTabProps) => {
    const activeTab = useSelector(selectActiveTradingType);

    switch (activeTab) {
        case 'buy':
            return <BuyTab />;

        case 'exchange':
            return <ExchangeTab deviceKey={deviceKey} />;

        case 'sell':
            return <SellTab deviceKey={deviceKey} />;

        case 'concierge':
            return <ConciergeTab />;

        case undefined:
            return null;

        default:
            exhaustive(activeTab);
    }
};
