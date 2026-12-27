import { useSelector } from 'react-redux';

import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';

import {
    type StakingRootState,
    selectStakeableStakingProductDescriptorBySymbol,
    selectStakingProvider,
} from '@suite-common/earn-staking';
import { earnOnboardingActions } from '@suite-common/wallet-core';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { Text, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import {
    type RootStackParamList,
    RootStackRoutes,
    Screen,
    ScreenHeader,
    type StackNavigationProps,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { EarnConsentsDelegatingCard } from '../../components/earn/EarnConsentsDelegatingCard';
import { EarnLoadingScreen } from '../../components/earn/EarnLoadingScreen';
import { useNavigateBackAnalytics } from '../../hooks/earn/useNavigateBackAnalytics';

const titleStyle = prepareNativeStyle(utils => ({
    marginBottom: utils.spacings.sp44,
}));

export const EarnConsentsScreen = () => {
    const { applyStyle } = useNativeStyles();
    const route = useRoute<RouteProp<RootStackParamList, RootStackRoutes.EarnConsents>>();
    const navigation =
        useNavigation<StackNavigationProps<RootStackParamList, RootStackRoutes.EarnConsents>>();
    const { accountKey, amount, account } = route.params;
    const networkSymbol = account.symbol;
    const product = useSelector((state: StakingRootState) =>
        selectStakeableStakingProductDescriptorBySymbol(state, networkSymbol),
    );
    const providerName = useSelector((state: StakingRootState) =>
        product ? selectStakingProvider(state, product.providerId)?.name : undefined,
    );

    const { analytics, dispatch } = useServices(injectNativeAnalytics, injectDispatch);
    const registerNavigateBackAnalytics = useNavigateBackAnalytics({
        type: events.stakingStakeEvent.name,
        payload: {
            action: 'cancel',
            step: 'funds-maintained-modal',
            networkSymbol,
        },
    });

    const consentKey = product?.consentKey;
    if (!consentKey || !providerName) return <EarnLoadingScreen />;

    const handleConfirm = () => {
        dispatch(
            earnOnboardingActions.confirmEarnOnboarding({
                accountKey,
                opportunity: consentKey,
            }),
        );
        registerNavigateBackAnalytics();

        analytics.report({
            type: events.stakingStakeEvent.name,
            payload: {
                action: 'continue',
                step: 'funds-maintained-modal',
                networkSymbol,
            },
        });

        navigation.navigate(RootStackRoutes.StakingTransactionDataReview, {
            stakeType: 'stake',
            accountKey,
            amount,
        });
    };

    return (
        <Screen header={<ScreenHeader closeActionType="back" />}>
            <VStack marginTop="sp32" spacing="sp16">
                <Text variant="headline-md" style={applyStyle(titleStyle)}>
                    <Translation id="earn.consentsTitle" />
                </Text>
                <EarnConsentsDelegatingCard
                    symbol={networkSymbol}
                    providerName={providerName}
                    onConfirm={handleConfirm}
                />
            </VStack>
        </Screen>
    );
};
