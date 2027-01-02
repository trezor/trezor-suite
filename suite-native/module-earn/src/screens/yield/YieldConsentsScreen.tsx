import { type RouteProp, useRoute } from '@react-navigation/native';

import { events } from '@suite-common/analytics';
import {
    earnOnboardingActions,
    getEarnOpportunityKey,
    getYieldVaultContractAddress,
    isYieldDepositAvailable,
} from '@suite-common/wallet-core';
import { injectNativeAnalytics } from '@suite-native/analytics';
import { Text, VStack } from '@suite-native/atoms';
import { useYieldFlowData } from '@suite-native/earn';
import { Translation } from '@suite-native/intl';
import {
    Screen,
    ScreenHeader,
    type YieldStackParamList,
    type YieldStackRoutes,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { YieldConsentsProviderCard } from '../../components/yield/YieldConsentsProviderCard';
import { YieldDepositPausedScreen } from '../../components/yield/YieldDepositPausedScreen';
import { useNavigateBackAnalytics } from '../../hooks/earn/useNavigateBackAnalytics';
import { useStartYieldDepositFlow } from '../../hooks/yield/useStartYieldDepositFlow';

const titleStyle = prepareNativeStyle(utils => ({
    marginBottom: utils.spacings.sp32,
}));

type RouteProps = RouteProp<YieldStackParamList, YieldStackRoutes.YieldConsents>;

export const YieldConsentsScreen = () => {
    const { applyStyle } = useNativeStyles();
    const route = useRoute<RouteProps>();
    const { analytics, dispatch } = useServices(injectNativeAnalytics, injectDispatch);

    const yieldFlowData = useYieldFlowData(route.params);

    const {
        account,
        flowData,
        flowKey,
        providerName,
        tokenSymbol,
        vault,
        resolutionStatus,
        wrappedNativeSymbol,
    } = yieldFlowData;

    const { handleStartYieldDepositFlow, isStartingDepositFlow } = useStartYieldDepositFlow({
        flowData,
        flowKey,
        routeParams: route.params,
    });

    const registerNavigateBackAnalytics = useNavigateBackAnalytics({
        type: events.yieldNavigateEvent.name,
        payload: {
            action: 'cancel',
            from: 'deposit-legal-modal',
            to: 'deposit-legal-modal',
            networkSymbol: account?.symbol,
            vaultId: vault?.id,
        },
    });

    const handleConfirmConsents = () => {
        const vaultAddress = vault && getYieldVaultContractAddress(vault);
        if (!account || !vaultAddress) return;
        dispatch(
            earnOnboardingActions.confirmEarnOnboarding({
                accountKey: account.key,
                opportunity: getEarnOpportunityKey({ type: 'yield', vaultAddress }),
            }),
        );
        void handleStartYieldDepositFlow().then(destination => {
            if (!destination) {
                return;
            }

            analytics.report({
                type: events.yieldNavigateEvent.name,
                payload: {
                    action: 'continue',
                    from: 'deposit-legal-modal',
                    to: destination,
                    networkSymbol: account?.symbol,
                    vaultId: vault?.id,
                },
            });
            registerNavigateBackAnalytics();
        });
    };

    if (resolutionStatus !== 'resolved') {
        return;
    }

    if (!isYieldDepositAvailable(vault)) {
        return <YieldDepositPausedScreen />;
    }

    return (
        <Screen header={<ScreenHeader closeActionType="back" />}>
            <VStack marginTop="sp16" spacing="sp16">
                <Text variant="headline-md" style={applyStyle(titleStyle)}>
                    <Translation id="earn.yieldConsentsScreen.title" />
                </Text>
                <YieldConsentsProviderCard
                    providerName={providerName}
                    tokenSymbol={wrappedNativeSymbol ?? tokenSymbol}
                    onConfirm={handleConfirmConsents}
                    isConfirmLoading={isStartingDepositFlow}
                />
            </VStack>
        </Screen>
    );
};
