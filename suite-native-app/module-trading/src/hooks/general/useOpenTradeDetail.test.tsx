import { Pressable, Text } from 'react-native';

import {
    NavigationContainer,
    NavigationIndependentTree,
    StackActions,
    createNavigationContainerRef,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { type NativeAnalyticsDep, events } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import {
    RootStackRoutes,
    TradingStackRoutes,
    useNavigationRemoveGuard,
} from '@suite-native/navigation';
import { act, fireEvent, renderWithBasicProvider } from '@suite-native/test-utils';
import { createDeferred } from '@trezor/utils';

import { useOpenTradeDetail } from './useOpenTradeDetail';

type RootParamList = {
    [RootStackRoutes.AppTabs]: undefined;
    [RootStackRoutes.TradingStack]: { screen: TradingStackRoutes };
};

const RootStack = createNativeStackNavigator();
const TradingStack = createNativeStackNavigator();

let shouldInterceptRemove = false;
let broadcastPromise: Promise<void>;

const ReviewScreen = () => {
    const openTradeDetail = useOpenTradeDetail();
    useNavigationRemoveGuard({ isEnabled: shouldInterceptRemove });

    // The promise is not returned, because the press event would wait for the broadcast to finish.
    const handleSubmit = () => {
        broadcastPromise.then(() =>
            openTradeDetail({ orderId: 'order-123', tradingType: 'exchange' }),
        );
    };

    return (
        <Pressable onPress={handleSubmit}>
            <Text>submit</Text>
        </Pressable>
    );
};
const PreviewScreen = () => <Text>preview</Text>;
const TabsScreen = () => <Text>tabs</Text>;
const HistoryScreen = () => <Text>history</Text>;
const DetailScreen = () => <Text>detail</Text>;
const TradingNavigator = () => (
    <TradingStack.Navigator>
        <TradingStack.Screen
            name={TradingStackRoutes.TradingExchangePreview}
            component={PreviewScreen}
        />
        <TradingStack.Screen
            name={TradingStackRoutes.TradingExchangeTransactionReview}
            component={ReviewScreen}
        />
        <TradingStack.Screen name={TradingStackRoutes.TradingHistory} component={HistoryScreen} />
        <TradingStack.Screen
            name={TradingStackRoutes.TradingHistoryDetail}
            component={DetailScreen}
        />
    </TradingStack.Navigator>
);

describe('useOpenTradeDetail', () => {
    const analytics = mockNativeAnalytics();
    const services: NativeAnalyticsDep = { analytics };

    const renderNavigationWithReviewOpened = async () => {
        const navigationRef = createNavigationContainerRef<RootParamList>();

        const renderResult = await renderWithBasicProvider(
            <NavigationIndependentTree>
                <NavigationContainer ref={navigationRef}>
                    <RootStack.Navigator>
                        <RootStack.Screen name={RootStackRoutes.AppTabs} component={TabsScreen} />
                        <RootStack.Screen
                            name={RootStackRoutes.TradingStack}
                            component={TradingNavigator}
                        />
                    </RootStack.Navigator>
                </NavigationContainer>
            </NavigationIndependentTree>,
            { services },
        );
        await act(() =>
            navigationRef.navigate(RootStackRoutes.TradingStack, {
                screen: TradingStackRoutes.TradingExchangePreview,
            }),
        );
        await act(() =>
            navigationRef.navigate(RootStackRoutes.TradingStack, {
                screen: TradingStackRoutes.TradingExchangeTransactionReview,
            }),
        );

        return { navigationRef, ...renderResult };
    };

    beforeEach(() => {
        jest.clearAllMocks();
        shouldInterceptRemove = false;
        broadcastPromise = Promise.resolve();
    });

    it.each([
        ['without a remove guard', false],
        ['with a remove guard', true],
    ])(
        'should go from the review straight to the trade detail %s',
        async (_, isRemoveIntercepted) => {
            shouldInterceptRemove = isRemoveIntercepted;
            const { navigationRef, getByText } = await renderNavigationWithReviewOpened();
            const visitedRouteNames: (string | undefined)[] = [];
            navigationRef.addListener('state', () => {
                visitedRouteNames.push(navigationRef.getCurrentRoute()?.name);
            });

            await fireEvent.press(getByText('submit'));

            expect(new Set(visitedRouteNames)).toEqual(
                new Set([TradingStackRoutes.TradingHistoryDetail]),
            );
            expect(navigationRef.getCurrentRoute()?.params).toEqual({ orderId: 'order-123' });
        },
    );

    it('should go back from the trade detail to the trade history and then to the tabs', async () => {
        const { navigationRef, getByText } = await renderNavigationWithReviewOpened();
        const tabsRouteKey = navigationRef.getRootState().routes[0]?.key;

        await fireEvent.press(getByText('submit'));
        await act(() => navigationRef.goBack());

        expect(navigationRef.getCurrentRoute()?.name).toBe(TradingStackRoutes.TradingHistory);

        await act(() => navigationRef.goBack());

        // The same key means that the trading form underneath stayed mounted.
        expect(navigationRef.getCurrentRoute()?.key).toBe(tabsRouteKey);
    });

    it('should open the trade detail when the flow was left before the trade got submitted', async () => {
        const broadcast = createDeferred();
        broadcastPromise = broadcast.promise;
        const { navigationRef, getByText } = await renderNavigationWithReviewOpened();

        await fireEvent.press(getByText('submit'));
        await act(() => navigationRef.dispatch(StackActions.popTo(RootStackRoutes.AppTabs)));
        expect(navigationRef.getCurrentRoute()?.name).toBe(RootStackRoutes.AppTabs);

        await act(() => broadcast.resolve());

        expect(navigationRef.getCurrentRoute()).toMatchObject({
            name: TradingStackRoutes.TradingHistoryDetail,
            params: { orderId: 'order-123' },
        });
    });

    it('should report the trade success', async () => {
        const { getByText } = await renderNavigationWithReviewOpened();

        await fireEvent.press(getByText('submit'));

        expect(analytics.report).toHaveBeenCalledTimes(1);
        expect(analytics.report).toHaveBeenCalledWith({
            type: events.tradingSuccessEvent.name,
            payload: { type: 'exchange' },
        });
    });
});
