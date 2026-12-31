import { useCallback, useEffect, useMemo } from 'react';
import { useSelector } from 'react-redux';

import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';

import { events } from '@suite-common/analytics';
import { TokenMetadataProvider } from '@suite-common/token';
import {
    type YieldRootState,
    getYieldWithdrawCompletedValues,
    selectYieldSessionByFlowKey,
    yieldActions,
} from '@suite-common/wallet-core';
import { injectNativeAnalytics } from '@suite-native/analytics';
import { useYieldFlowData } from '@suite-native/earn';
import { Translation } from '@suite-native/intl';
import {
    type StackNavigationProps,
    type YieldStackParamList,
    YieldStackRoutes,
    useNavigateToInitialScreen,
    useNavigationRemoveGuard,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { EarnCompleteScreenContent } from '../../components/earn/EarnCompleteScreenContent';
import { getYieldWithdrawCompleteRows } from '../../components/yield/YieldCompleteScreenPresets';
import { yieldFlowDataToTokenMetadataSources } from '../../utils/yield/yieldFlowDataToTokenMetadataSources';

type RouteProps = RouteProp<YieldStackParamList, YieldStackRoutes.YieldWithdrawComplete>;
type NavigationProps = StackNavigationProps<
    YieldStackParamList,
    YieldStackRoutes.YieldWithdrawComplete
>;

export const YieldWithdrawCompleteScreen = () => {
    const route = useRoute<RouteProps>();
    const navigation = useNavigation<NavigationProps>();
    const navigateToInitialScreen = useNavigateToInitialScreen();

    const yieldFlowData = useYieldFlowData(route.params);
    const { account, flowKey, receiptToken, resolutionStatus, token, vault } = yieldFlowData;

    const session = useSelector((state: YieldRootState) =>
        selectYieldSessionByFlowKey(state, 'withdraw', flowKey),
    );
    const { analytics, dispatch } = useServices(injectNativeAnalytics, injectDispatch);

    const handleExit = useCallback(() => {
        analytics.report({
            type: events.yieldNavigateEvent.name,
            payload: {
                action: 'continue',
                from: 'withdraw-form',
                to: 'earn-dashboard',
                networkSymbol: account?.symbol,
                vaultId: vault?.id,
            },
        });

        if (flowKey) {
            dispatch(yieldActions.disposeSession({ flowType: 'withdraw', flowKey }));
        }

        navigateToInitialScreen();
    }, [account?.symbol, analytics, dispatch, flowKey, navigateToInitialScreen, vault?.id]);

    const { forceNavigation } = useNavigationRemoveGuard({
        onBlocked: params => params.forceNavigation(handleExit),
    });

    useEffect(() => {
        if (resolutionStatus !== 'resolved') {
            return;
        }

        if (!session) {
            forceNavigation(navigateToInitialScreen);

            return;
        }

        if (session.step !== 'complete') {
            navigation.replace(YieldStackRoutes.YieldWithdraw, route.params);
        }
    }, [
        forceNavigation,
        navigation,
        navigateToInitialScreen,
        resolutionStatus,
        route.params,
        session,
    ]);

    const rows = useMemo(() => {
        if (resolutionStatus !== 'resolved' || !session) {
            return [];
        }

        const { completedAmount, completedReceivedAmount, unwrappedAmount } = session.result;

        const { input, output } = getYieldWithdrawCompletedValues({
            networkSymbol: account.symbol,
            operation: session.withdrawOperation,
            completedAmount,
            completedReceivedAmount,
            unwrappedAmount,
            token,
            receiptToken,
            pricePerShareState: vault.state?.pricePerShareState,
        });

        return getYieldWithdrawCompleteRows({
            accountSymbol: account.symbol,
            receivedAmount: {
                value: output.amount,
                tokenContract: output.token.contractAddress,
            },
            withdrawalAmount: {
                value: input.amount,
                tokenContract: input.token.contractAddress,
            },
        });
    }, [account, receiptToken, resolutionStatus, session, token, vault]);

    if (resolutionStatus !== 'resolved' || session?.step !== 'complete') {
        return null;
    }

    const content = (
        <EarnCompleteScreenContent
            type="withdraw"
            feedbackContext={{ feature: 'yield', vaultId: vault.id }}
            buttonTranslationId="earn.yieldCompleteScreen.backToOverview"
            onButtonPress={() => forceNavigation(handleExit)}
            rows={rows}
            title={<Translation id="earn.yieldWithdrawCompleteScreen.title" />}
            subtitle={<Translation id="earn.yieldWithdrawCompleteScreen.subtitle" />}
        />
    );

    return (
        <TokenMetadataProvider sources={yieldFlowDataToTokenMetadataSources(yieldFlowData)}>
            {content}
        </TokenMetadataProvider>
    );
};
