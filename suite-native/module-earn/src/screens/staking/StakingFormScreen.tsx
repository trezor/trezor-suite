import { useCallback, useState } from 'react';
import { Keyboard } from 'react-native';
import { useSelector } from 'react-redux';

import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';

import {
    type StakingRootState,
    selectStakeableStakingProductDescriptorBySymbol,
} from '@suite-common/earn-staking';
import { type NetworksRootState, selectNativeTokenName } from '@suite-common/networks';
import {
    type AccountsRootState,
    type EarnOnboardingRootState,
    getEarnOpportunityKey,
    selectAccountNetworkSymbol,
    selectIsEarnOnboardingConfirmed,
} from '@suite-common/wallet-core';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { type ActiveView, Box } from '@suite-native/atoms';
import { Form } from '@suite-native/forms';
import { Translation } from '@suite-native/intl';
import {
    type RootStackParamList,
    RootStackRoutes,
    Screen,
    ScreenHeader,
    type StackNavigationProps,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';

import { EarnAmountCard } from '../../components/earn/EarnAmountCard';
import { EarnFeeSection } from '../../components/earn/EarnFeeSection';
import { EarnOutputFields } from '../../components/earn/EarnOutputFields';
import { StakingFormScreenFooter } from '../../components/staking/StakingFormScreenFooter';
import { StakingNoBalanceContent } from '../../components/staking/StakingNoBalanceContent';
import { StakingPendingTransactionModal } from '../../components/staking/StakingPendingTransactionModal';
import { useEarnDeviceStatus } from '../../hooks/earn/useEarnDeviceStatus';
import { useNavigateBackAnalytics } from '../../hooks/earn/useNavigateBackAnalytics';
import { useStakingForm } from '../../hooks/staking/useStakingForm';
import { useStakingPendingTransaction } from '../../hooks/staking/useStakingPendingTransaction';
import { isBalanceBelowStakingMinimum } from '../../utils/staking/isBalanceBelowStakingMinimum';

export const StakingFormScreen = () => {
    const route = useRoute<RouteProp<RootStackParamList, RootStackRoutes.StakingForm>>();
    const { accountKey, pendingTransaction } = route.params;
    const navigation =
        useNavigation<StackNavigationProps<RootStackParamList, RootStackRoutes.StakingForm>>();

    const stakingForm = useStakingForm(accountKey, !!pendingTransaction);

    const { isPending, pendingModal } = useStakingPendingTransaction({
        accountKey,
        pendingTransaction,
        stakeType: 'stake',
    });
    const isOnboardingConfirmed = useSelector((state: EarnOnboardingRootState) =>
        selectIsEarnOnboardingConfirmed(
            state,
            accountKey,
            getEarnOpportunityKey({ type: 'staking', provider: 'everstake' }),
        ),
    );
    const networkSymbol = useSelector((state: AccountsRootState) =>
        selectAccountNetworkSymbol(state, accountKey),
    );
    const nativeTokenName = useSelector((state: NetworksRootState) =>
        networkSymbol ? selectNativeTokenName(state, networkSymbol) : undefined,
    );
    const stakingLimits = useSelector((state: StakingRootState) =>
        networkSymbol
            ? (selectStakeableStakingProductDescriptorBySymbol(state, networkSymbol)?.limits ??
              null)
            : null,
    );

    const { analytics } = useServices(injectNativeAnalytics);
    const deviceStatus = useEarnDeviceStatus();
    const [currency, setCurrency] = useState<'crypto' | 'fiat'>('crypto');
    const handleCurrencyChange = useCallback((activeView: ActiveView) => {
        setCurrency(activeView === 'primary' ? 'crypto' : 'fiat');
    }, []);
    const showNoBalance =
        !!stakingForm &&
        !pendingTransaction &&
        isBalanceBelowStakingMinimum({
            availableBalance: stakingForm.account.availableBalance,
            limits: stakingLimits,
        });
    const registerNavigateBackAnalytics = useNavigateBackAnalytics(
        {
            type: events.stakingStakeEvent.name,
            payload: {
                action: 'cancel',
                step: showNoBalance ? 'insufficient-balance-screen' : 'stake-form-modal',
                networkSymbol: networkSymbol ?? undefined,
                ...(!showNoBalance && { currency }),
            },
        },
        !!stakingForm && !isPending,
    );

    if (!stakingForm) {
        return null;
    }

    const {
        form,
        amountValue,
        account,
        formDraft,
        formDraftKey,
        hasFeeEstimationError,
        isComposingFeeLevels,
        retryFeeEstimation,
        isFeeReady,
        updateFeeLevelThunk,
    } = stakingForm;
    const {
        formState: { isValid },
    } = form;

    if (showNoBalance) {
        return <StakingNoBalanceContent accountKey={accountKey} />;
    }

    const handleSubmit = form.handleSubmit(() => {
        Keyboard.dismiss();
        registerNavigateBackAnalytics();
        analytics.report({
            type: events.stakingStakeEvent.name,
            payload: {
                action: 'continue',
                deviceStatus,
                step: 'stake-form-modal',
                networkSymbol: account.symbol,
                currency,
            },
        });
        if (isOnboardingConfirmed) {
            navigation.navigate(RootStackRoutes.StakingTransactionDataReview, {
                stakeType: 'stake',
                accountKey,
                amount: amountValue,
            });

            return;
        }
        navigation.navigate(RootStackRoutes.EarnConsents, {
            accountKey,
            amount: amountValue,
            account,
        });
    });

    return (
        <Screen
            header={
                <ScreenHeader
                    title={
                        <Translation
                            id="earn.earnFormScreen.title"
                            values={{ assetName: nativeTokenName }}
                        />
                    }
                />
            }
            footer={
                <StakingFormScreenFooter
                    symbol={account.symbol}
                    amountValue={amountValue}
                    isDisabled={!isValid || !isFeeReady || isPending}
                    onPress={() => handleSubmit()}
                />
            }
            footerHorizontalPadding="sp16"
        >
            {/* Keep the native parent stable when pointerEvents changes during navigation. */}
            <Box collapsable={false} pointerEvents={isPending ? 'none' : 'auto'}>
                <EarnAmountCard accountKey={accountKey} />
                <Box marginTop="sp16">
                    <Form form={form}>
                        <EarnOutputFields
                            accountKey={accountKey}
                            onCurrencyChange={handleCurrencyChange}
                        />
                    </Form>
                </Box>
                {isValid && (
                    <Box marginTop="sp24">
                        <EarnFeeSection
                            accountKey={accountKey}
                            fees={{
                                hasFeeEstimationError,
                                isComposingFeeLevels,
                                retryFeeEstimation,
                                updateFeeLevelThunk,
                                selectedFee: formDraft?.selectedFee ?? 'normal',
                                formDraft,
                                formDraftKey,
                            }}
                        />
                    </Box>
                )}
            </Box>

            <StakingPendingTransactionModal
                accountKey={accountKey}
                pendingModal={pendingModal}
                stakeType="stake"
            />
        </Screen>
    );
};
