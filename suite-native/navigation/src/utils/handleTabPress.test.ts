import { StackActions } from '@react-navigation/native';

import { AccountsStackRoutes, AppTabsRoutes, RootStackRoutes } from '../routes';
import { handleTabPress } from './handleTabPress';

describe('handleTabPress', () => {
    const tab = {
        routeName: AppTabsRoutes.AccountsStack,
        params: { screen: AccountsStackRoutes.Accounts },
    };
    const routeKey = 'accounts';
    const createPress = ({ isDetailOpen = false, defaultPrevented = false } = {}) => {
        const dispatch = jest.fn();
        const navigation = {
            emit: jest.fn().mockReturnValue({ defaultPrevented }),
            getParent: jest.fn().mockReturnValue({ dispatch }),
            isFocused: () => !isDetailOpen,
            navigate: jest.fn(),
        };
        const press = { navigation, routeKey, tab, isFocused: false, isSideTab: true };

        return { press, navigation, dispatch };
    };

    it.each([true, false])(
        'pops the root stack to the requested tab from a detail screen (reselect: %s)',
        isFocused => {
            const { press, navigation, dispatch } = createPress({ isDetailOpen: true });

            handleTabPress({ ...press, isFocused });

            expect(dispatch).toHaveBeenCalledWith(
                StackActions.popTo(RootStackRoutes.AppTabs, {
                    screen: tab.routeName,
                    params: tab.params,
                }),
            );
            expect(navigation.navigate).not.toHaveBeenCalled();
        },
    );

    it('navigates within the tabs when no detail screen covers them', () => {
        const { press, navigation, dispatch } = createPress();

        handleTabPress(press);

        expect(navigation.navigate).toHaveBeenCalledWith(tab.routeName, tab.params);
        expect(dispatch).not.toHaveBeenCalled();
    });

    it('emits a tab press without navigating when reselecting the current tab', () => {
        const { press, navigation, dispatch } = createPress();

        handleTabPress({ ...press, isFocused: true });

        expect(navigation.emit).toHaveBeenCalledWith({
            type: 'tabPress',
            target: routeKey,
            canPreventDefault: true,
        });
        expect(navigation.navigate).not.toHaveBeenCalled();
        expect(dispatch).not.toHaveBeenCalled();
    });

    it('keeps the detail screen open when the tab press is prevented', () => {
        const { press, navigation, dispatch } = createPress({
            isDetailOpen: true,
            defaultPrevented: true,
        });

        handleTabPress(press);

        expect(dispatch).not.toHaveBeenCalled();
        expect(navigation.navigate).not.toHaveBeenCalled();
    });
});
