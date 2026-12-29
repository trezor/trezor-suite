import { useCallback, useState } from 'react';
import { Keyboard } from 'react-native';
import { useSelector } from 'react-redux';

import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';

import { type AccountsRootState, selectAccountNetworkSymbol } from '@suite-common/wallet-core';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { AssetSymbol } from '@suite-native/assets';
import {
    type ActiveView,
    BannerInline,
    Box,
    Button,
    ScreenFooterGradient,
} from '@suite-native/atoms';
import { Form } from '@suite-native/forms';
import { Translation } from '@suite-native/intl';
import {
    type RootStackParamList,
    RootStackRoutes,
    Screen,
    type StackNavigationProps,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { MAX_DEACTIVATE_ACCOUNTS_WITH_SPLIT } from '@trezor/network-solana/constants';

import { EarnAmountCard } from '../../components/earn/EarnAmountCard';
import { EarnFeeSection } from '../../components/earn/EarnFeeSection';
import { EarnOutputFields } from '../../components/earn/EarnOutputFields';
import { SolanaUnstakeAmountBoundsAlert } from '../../components/staking/SolanaUnstakeAmountBoundsAlert';
import { StakingPendingTransactionModal } from '../../components/staking/StakingPendingTransactionModal';
import { UnstakeCanClaimAlert } from '../../components/staking/UnstakeCanClaimAlert';
import { UnstakeFlowScreenHeader } from '../../components/staking/UnstakeFlowScreenHeader';
import { UnstakingTimelineCard } from '../../components/staking/UnstakingTimelineCard';
import { useEarnDeviceStatus } from '../../hooks/earn/useEarnDeviceStatus';
import { useNavigateBackAnalytics } from '../../hooks/earn/useNavigateBackAnalytics';
import { useSolanaStakingLimit } from '../../hooks/staking/useSolanaStakingLimit';
import { useStakingPendingTransaction } from '../../hooks/staking/useStakingPendingTransaction';
import { useUnstakeForm } from '../../hooks/staking/useUnstakeForm';

export const UnstakeFlowScreen = () => {
    const route = useRoute<RouteProp<RootStackParamList, RootStackRoutes.UnstakeFlow>>();
    const { accountKey, pendingTransaction } = route.params;
    const navigation =
        useNavigation<StackNavigationProps<RootStackParamList, RootStackRoutes.UnstakeFlow>>();

    const { isSubmitted, isPending, pendingModal } = useStakingPendingTransaction({
        accountKey,
        pendingTransaction,
        stakeType: 'unstake',
    });

    const unstakeForm = useUnstakeForm(accountKey, isSubmitted);

    const networkSymbol = useSelector((state: AccountsRootState) =>
        selectAccountNetworkSymbol(state, accountKey),
    );
    const { analytics } = useServices(injectNativeAnalytics);
    const deviceStatus = useEarnDeviceStatus();
    const [currency, setCurrency] = useState<'crypto' | 'fiat'>('crypto');
    const handleCurrencyChange = useCallback((activeView: ActiveView) => {
        setCurrency(activeView === 'primary' ? 'crypto' : 'fiat');
    }, []);
    const registerNavigateBackAnalytics = useNavigateBackAnalytics(
        {
            type: events.stakingUnstakeEvent.name,
            payload: {
                action: 'cancel',
                step: 'unstake-form-modal',
                networkSymbol: networkSymbol ?? undefined,
                currency,
            },
        },
        !isPending,
    );

    const { isLimitExceeded: isAccountLimitExceeded, formattedAmount: unstakeLimitAmount } =
        useSolanaStakingLimit({
            accountKey,
            type: 'unstake',
            amount: unstakeForm?.amountValue,
        });

    if (!unstakeForm) return null;

    const {
        form,
        account,
        amountValue,
        unstakableBalance,
        canClaim,
        claimableAmount,
        showNetworkFeeWarning,
        formDraft,
        formDraftKey,
        hasFeeEstimationError,
        isComposingFeeLevels,
        retryFeeEstimation,
        isFeeReady,
        updateFeeLevelThunk,
        approximatedInstantEthAmount,
    } = unstakeForm;

    const {
        formState: { isValid },
    } = form;

    const handleReviewAndSign = form.handleSubmit(() => {
        Keyboard.dismiss();
        registerNavigateBackAnalytics();

        analytics.report({
            type: events.stakingUnstakeEvent.name,
            payload: {
                action: 'continue',
                deviceStatus,
                step: 'unstake-form-modal',
                networkSymbol: networkSymbol ?? undefined,
                currency,
            },
        });

        navigation.navigate(RootStackRoutes.StakingTransactionDataReview, {
            stakeType: 'unstake',
            accountKey,
            amount: amountValue,
        });
    });

    return (
        <Screen
            header={<UnstakeFlowScreenHeader />}
            isFooterKeyboardAware={false}
            footer={
                <>
                    <ScreenFooterGradient />
                    <Box paddingBottom="sp16">
                        <Button
                            isDisabled={!isValid || !isFeeReady || isPending}
                            onPress={() => handleReviewAndSign()}
                        >
                            <Translation id="earn.stakingFormScreen.reviewAndSign" />
                        </Button>
                    </Box>
                </>
            }
            footerHorizontalPadding="sp16"
        >
            {/* Keep the native parent stable when pointerEvents changes during navigation. */}
            <Box collapsable={false} pointerEvents={isPending ? 'none' : 'auto'}>
                <EarnAmountCard
                    accountKey={accountKey}
                    label={<Translation id="earn.stakingFormScreen.staked" />}
                    cryptoAmount={unstakableBalance ?? undefined}
                />

                {isAccountLimitExceeded && networkSymbol && (
                    <Box marginTop="sp16">
                        <BannerInline
                            intent="info"
                            title={
                                <Translation
                                    id="earn.unstakeFlowScreen.accountLimitBanner"
                                    values={{
                                        limit: MAX_DEACTIVATE_ACCOUNTS_WITH_SPLIT,
                                        amount: unstakeLimitAmount,
                                        symbol: (
                                            <AssetSymbol
                                                networkSymbol={networkSymbol}
                                                variant="body-sm"
                                                color="contentInfo"
                                            />
                                        ),
                                    }}
                                />
                            }
                        />
                    </Box>
                )}

                {canClaim && networkSymbol && (
                    <Box marginTop="sp16">
                        <UnstakeCanClaimAlert
                            claimableAmount={claimableAmount}
                            symbol={networkSymbol}
                        />
                    </Box>
                )}

                <Box marginTop="sp16">
                    <UnstakingTimelineCard accountKey={accountKey} />
                </Box>

                <Form form={form}>
                    <Box marginTop="sp16">
                        <EarnOutputFields
                            accountKey={accountKey}
                            maxAmount={unstakableBalance}
                            maxButtonVariant="unstake"
                            isWithdrawalFeesBannerVisible={false}
                            unstakeInstantAmount={approximatedInstantEthAmount}
                            onCurrencyChange={handleCurrencyChange}
                        />
                    </Box>
                    <Box marginTop="sp16">
                        <SolanaUnstakeAmountBoundsAlert
                            account={account}
                            amountValue={amountValue}
                        />
                    </Box>
                </Form>
                {showNetworkFeeWarning && (
                    <Box marginTop="sp16">
                        <BannerInline
                            intent="warning"
                            title={<Translation id="earn.stakingFormScreen.networkFeeWarning" />}
                        />
                    </Box>
                )}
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
                stakeType="unstake"
            />
        </Screen>
    );
};
