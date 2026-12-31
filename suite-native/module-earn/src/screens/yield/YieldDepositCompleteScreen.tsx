import { useCallback, useEffect, useMemo } from 'react';
import { useSelector } from 'react-redux';

import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';

import { events } from '@suite-common/analytics';
import { TokenMetadataProvider } from '@suite-common/token';
import {
    type YieldRootState,
    selectYieldSessionByFlowKey,
    yieldActions,
} from '@suite-common/wallet-core';
import { injectNativeAnalytics } from '@suite-native/analytics';
import { Text, useBottomSheetModal } from '@suite-native/atoms';
import { useYieldFlowData } from '@suite-native/earn';
import { Translation } from '@suite-native/intl';
import {
    type StackNavigationProps,
    type YieldStackParamList,
    YieldStackRoutes,
    useNavigateToInitialScreen,
    useNavigationRemoveGuard,
} from '@suite-native/navigation';
import { selectIsRegionRestricted } from '@suite-native/regions';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { ApyDottedUnderline } from '../../components/earn/ApyDottedUnderline';
import { ApyValue } from '../../components/earn/ApyValue';
import { EarnCompleteScreenContent } from '../../components/earn/EarnCompleteScreenContent';
import { YieldApyBreakdownBottomSheet } from '../../components/yield/YieldApyBreakdownBottomSheet';
import { getYieldDepositCompleteRows } from '../../components/yield/YieldCompleteScreenPresets';
import { yieldFlowDataToTokenMetadataSources } from '../../utils/yield/yieldFlowDataToTokenMetadataSources';

type RouteProps = RouteProp<YieldStackParamList, YieldStackRoutes.YieldDepositComplete>;
type NavigationProps = StackNavigationProps<
    YieldStackParamList,
    YieldStackRoutes.YieldDepositComplete
>;

export const YieldDepositCompleteScreen = () => {
    const route = useRoute<RouteProps>();
    const navigation = useNavigation<NavigationProps>();
    const navigateToInitialScreen = useNavigateToInitialScreen();
    const isRegionRestricted = useSelector(selectIsRegionRestricted);

    const yieldFlowData = useYieldFlowData(route.params);
    const { vault, account, apy, flowData, flowKey, resolutionStatus } = yieldFlowData;

    const session = useSelector((state: YieldRootState) =>
        selectYieldSessionByFlowKey(state, 'deposit', flowKey),
    );

    const {
        bottomSheetRef: apyBreakdownBottomSheetRef,
        openModal: openApyBreakdownBottomSheet,
        closeModal: closeApyBreakdownBottomSheet,
    } = useBottomSheetModal();

    const { analytics, dispatch } = useServices(injectNativeAnalytics, injectDispatch);

    const handleExit = useCallback(() => {
        analytics.report({
            type: events.yieldNavigateEvent.name,
            payload: {
                action: 'continue',
                from: 'deposit-form',
                to: 'earn-dashboard',
                networkSymbol: account?.symbol,
                vaultId: vault?.id,
            },
        });

        if (flowKey) {
            dispatch(yieldActions.disposeSession({ flowType: 'deposit', flowKey }));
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
            navigation.replace(YieldStackRoutes.YieldDeposit, route.params);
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

        const hasWrappedInput = !!session.result.wrappedAmount;

        return getYieldDepositCompleteRows({
            accountSymbol: account.symbol,
            apyValue: !isRegionRestricted && (
                <ApyDottedUnderline onPress={openApyBreakdownBottomSheet}>
                    <Text variant="body-md" color="contentPrimary">
                        <ApyValue apy={apy} />
                    </Text>
                </ApyDottedUnderline>
            ),
            receivedAmount: {
                value: session.result.completedReceivedAmount,
                tokenContract: flowData.receiptToken.contractAddress,
            },
            sentAmount: {
                value: session.result.completedAmount,
                tokenContract: hasWrappedInput ? undefined : flowData.token.contractAddress,
            },
        });
    }, [
        openApyBreakdownBottomSheet,
        account,
        apy,
        flowData,
        isRegionRestricted,
        resolutionStatus,
        session,
    ]);

    if (resolutionStatus !== 'resolved' || session?.step !== 'complete') {
        return null;
    }

    const content = (
        <>
            <EarnCompleteScreenContent
                type="deposit"
                feedbackContext={{ feature: 'yield', vaultId: vault.id }}
                buttonTranslationId="earn.yieldCompleteScreen.backToOverview"
                onButtonPress={() => forceNavigation(handleExit)}
                rows={rows}
                title={<Translation id="earn.yieldDepositCompleteScreen.title" />}
                subtitle={
                    !isRegionRestricted && (
                        <Translation id="earn.yieldDepositCompleteScreen.subtitle" />
                    )
                }
            />

            {!isRegionRestricted && (
                <YieldApyBreakdownBottomSheet
                    ref={apyBreakdownBottomSheetRef}
                    onClose={closeApyBreakdownBottomSheet}
                    account={account}
                    vault={vault}
                />
            )}
        </>
    );

    return (
        <TokenMetadataProvider sources={yieldFlowDataToTokenMetadataSources(yieldFlowData)}>
            {content}
        </TokenMetadataProvider>
    );
};
