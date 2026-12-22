import { useSelector } from 'react-redux';

import { selectHasBitcoinOnlyFirmware } from '@suite-common/device';
import { AccountsStackRoutes, AppTabsRoutes, type TabsOptions } from '@suite-native/navigation';
import { selectIsTradingEnabled } from '@suite-native/trading-shared';

import { enhanceTabOption } from './enhanceTabOption';

const homeStack = enhanceTabOption({
    routeName: AppTabsRoutes.HomeStack,
    iconName: 'house',
    focusedIconName: 'houseFilled',
});

const accountsStack = enhanceTabOption({
    routeName: AppTabsRoutes.AccountsStack,
    iconName: 'discover',
    focusedIconName: 'discoverFilled',
    params: {
        screen: AccountsStackRoutes.Accounts,
    },
});

const earnStack = enhanceTabOption({
    routeName: AppTabsRoutes.EarnStack,
    iconName: 'piggyBank',
    focusedIconName: 'piggyBankFilled',
});

const trading = enhanceTabOption({
    routeName: AppTabsRoutes.Trading,
    iconName: 'repeat',
    focusedIconName: 'repeat',
});

const settings = enhanceTabOption({
    routeName: AppTabsRoutes.Settings,
    iconName: 'gear',
    focusedIconName: 'gearFilled',
});

export const useRootTabsOptions = (): TabsOptions => {
    const isTradingEnabled = useSelector(selectIsTradingEnabled);
    const isBitcoinOnlyFirmware = useSelector(selectHasBitcoinOnlyFirmware);

    return {
        ...homeStack,
        ...accountsStack,
        ...(isTradingEnabled && trading),
        ...(!isBitcoinOnlyFirmware && earnStack),
        ...settings,
    };
};
