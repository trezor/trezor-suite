import { useCallback, useEffect } from 'react';
import { useSelector } from 'react-redux';

import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';

import { events } from '@suite-common/analytics';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { getYieldClaimFeedbackContext } from '@suite-common/feedback';
import { TokenMetadataProvider } from '@suite-common/token';
import {
    type AccountsRootState,
    type YieldRootState,
    selectAccountNetworkSymbol,
    selectYieldSessionByFlowKey,
    yieldActions,
} from '@suite-common/wallet-core';
import { injectNativeAnalytics } from '@suite-native/analytics';
import { Translation } from '@suite-native/intl';
import {
    type StackNavigationProps,
    type YieldStackParamList,
    YieldStackRoutes,
    useInterceptNativeNavigation,
    useNavigateToInitialScreen,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { EarnCompleteScreenContent } from '../../components/earn/EarnCompleteScreenContent';
import { getYieldClaimCompleteRows } from '../../components/yield/YieldCompleteScreenPresets';
import { yieldCompleteRewardsToTokenMetadataSources } from '../../utils/yield/yieldCompleteRewardsToTokenMetadataSources';

type RouteProps = RouteProp<YieldStackParamList, YieldStackRoutes.YieldClaimComplete>;
type NavigationProps = StackNavigationProps<
    YieldStackParamList,
    YieldStackRoutes.YieldClaimComplete
>;

export const YieldClaimCompleteScreen = () => {
    const route = useRoute<RouteProps>();
    const navigation = useNavigation<NavigationProps>();
    const navigateToInitialScreen = useNavigateToInitialScreen();
    const { accountKey } = route.params;
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const session = useSelector((state: YieldRootState) =>
        selectYieldSessionByFlowKey(state, 'claim', accountKey),
    );
    const networkSymbol = useSelector((state: AccountsRootState) =>
        selectAccountNetworkSymbol(state, accountKey),
    );
    const { analytics, dispatch } = useServices(injectNativeAnalytics, injectDispatch);

    const handleExit = useCallback(() => {
        analytics.report({
            type: events.yieldNavigateEvent.name,
            payload: {
                action: 'continue',
                from: 'claim-form',
                to: 'earn-dashboard',
                networkSymbol: networkSymbol ?? undefined,
            },
        });

        navigateToInitialScreen();
        dispatch(yieldActions.disposeSession({ flowType: 'claim', flowKey: accountKey }));
    }, [accountKey, analytics, dispatch, navigateToInitialScreen, networkSymbol]);

    useInterceptNativeNavigation({ onPress: handleExit });

    useEffect(() => {
        if (!session) {
            navigateToInitialScreen();

            return;
        }

        if (session.step !== 'complete') {
            navigation.replace(YieldStackRoutes.YieldClaim, route.params);
        }
    }, [navigateToInitialScreen, navigation, route.params, session]);

    if (session?.step !== 'complete') {
        return null;
    }

    const { completedRewards } = session.result;
    const rows = getYieldClaimCompleteRows(completedRewards);

    const content = (
        <EarnCompleteScreenContent
            deviceKey={selectedDeviceKey}
            type="claim"
            feedbackContext={getYieldClaimFeedbackContext(completedRewards, networkSymbol)}
            buttonTranslationId="earn.yieldCompleteScreen.backToOverview"
            onButtonPress={handleExit}
            rows={rows}
            title={<Translation id="earn.yieldClaimCompleteScreen.title" />}
            subtitle={<Translation id="earn.yieldClaimCompleteScreen.subtitle" />}
        />
    );

    return (
        <TokenMetadataProvider
            sources={yieldCompleteRewardsToTokenMetadataSources(completedRewards)}
        >
            {content}
        </TokenMetadataProvider>
    );
};
