import { useCallback, useEffect } from 'react';
import { useSelector } from 'react-redux';

import { injectDesktopAnalytics } from '@suite/analytics';
import { useDevice } from '@suite/device';
import { FirmwareUpgradeNeededModal } from '@suite/firmware-upgrade';
import { Translation, useTranslation } from '@suite/intl';
import { ContextMessage } from '@suite/message-system';
import { openModal } from '@suite/modal';
import { events } from '@suite-common/analytics';
import { type YieldAccountRewards } from '@suite-common/earn-stablecoin-api';
import { Context } from '@suite-common/message-system';
import {
    YIELD_FLOW_AVAILABLE_STEPS,
    type YieldRootState,
    hasYieldSessionTransactionActivity,
    isYieldSupported,
    selectYieldSession,
    selectYieldTxReview,
    selectYieldTxReviewAccountKey,
    yieldActions,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { Banner, Button, Card, Column, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { claimMerklRewardsThunk } from '#src/actions/wallet/stablecoin-yield/claimMerklRewardsThunk';
import { useEarnDeviceStatus } from '#src/hooks/earn/useEarnDeviceStatus';
import { useFirmwareUpgradeModal } from '#src/hooks/suite/useFirmwareUpgradeModal';
import { useMessageSystemYield } from '#src/hooks/suite/useMessageSystemYield';
import { useDeviceReadyGuardWithToast } from '#src/hooks/wallet/useDeviceReadyGuardWithToast';

import { YieldClaimFeeWarning } from './YieldClaimFeeWarning';
import { YieldRewardsList } from './YieldRewardsList';
import { useMerklRewards } from './hooks/useMerklRewards';
import { EarnRewardsErrorBanner } from '../../common/EarnRewardsErrorBanner';
import { YieldDisabledBanner } from '../common/YieldDisabledBanner';
import { YieldFlowCompleteClaim } from '../common/YieldFlowCompleteClaim';
import { YieldFlowStepList } from '../common/YieldFlowStepList';
import { YieldPendingTransaction } from '../common/YieldPendingTransaction';
import { useYieldPendingTransactionTracking } from '../hooks/useYieldPendingTransactionTracking';

type YieldClaimProps = {
    account: Account;
};

export const YieldClaim = ({ account }: YieldClaimProps) => {
    const deviceStatus = useEarnDeviceStatus();
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const { device } = useDevice();
    const { translationString } = useTranslation();
    const flowKey = account.key;
    const { isDisabled, content, variant } = useMessageSystemYield('claim');
    const { isFirmwareModalOpen, openFirmwareModal, closeFirmwareModal, updateFirmware } =
        useFirmwareUpgradeModal();

    const yieldTxReview = useSelector(selectYieldTxReview);
    const yieldTxReviewAccountKey = useSelector(selectYieldTxReviewAccountKey);
    const claimSession = useSelector((state: YieldRootState) =>
        selectYieldSession(state, 'claim', flowKey),
    );
    const isClaimSubmitting =
        claimSession.action.isSubmitting ||
        (!!yieldTxReview.precomposedTx && yieldTxReviewAccountKey === account.key);
    const isClaiming = isClaimSubmitting || !!claimSession.action.pendingTransaction;
    // A flow that is already signing or has broadcast keeps its form, so the pending transaction
    // and the completion stay visible after the feature is disabled remotely.
    const isFormHidden =
        isDisabled && !isClaimSubmitting && !hasYieldSessionTransactionActivity(claimSession);
    const isClaimFirmwareOutdated = !isYieldSupported(device, { flowType: 'claim' });

    const ensureDeviceReady = useDeviceReadyGuardWithToast(account.deviceState);
    const { merklRewardsQuery, missingRateTickersQuery } = useMerklRewards(account);
    const accountRewards: YieldAccountRewards | undefined = merklRewardsQuery.isError
        ? undefined
        : merklRewardsQuery.data.accountsRewards[0];
    const isRewardsLoading = merklRewardsQuery.isLoading || missingRateTickersQuery.isLoading;

    const currentStep = claimSession.step === 'complete' ? 'complete' : 'action';

    useEffect(() => {
        dispatch(yieldActions.initSession({ flowType: 'claim', flowKey }));

        return () => {
            dispatch(yieldActions.disposeSession({ flowType: 'claim', flowKey }));
        };
    }, [dispatch, flowKey]);

    useYieldPendingTransactionTracking({
        account,
        flowType: 'claim',
        flowKey,
        waitForMerklToResolveClaim: merklRewardsQuery.waitForMerklToResolveClaim,
    });

    const handleClaim = async () => {
        if (!accountRewards || isDisabled) return;

        if (isClaimFirmwareOutdated) {
            openFirmwareModal();

            return;
        }

        const { account, rewards } = accountRewards;

        analytics.report({
            type: events.yieldClaimEvent.name,
            payload: {
                action: 'continue',
                deviceStatus,
                type: 'claim',
                networkSymbol: account.symbol,
                rewardCount: rewards.length,
            },
        });

        if (!(await ensureDeviceReady())) {
            return;
        }

        try {
            await dispatch(claimMerklRewardsThunk({ account, flowKey, rewards })).unwrap();
        } catch {
            // cancelled or rejected — isClaiming resets via Redux (discardTransaction in finally)
        }
    };

    const handleTxClick = useCallback(
        (txid: string) => {
            analytics.report({
                type: events.yieldInteractionEvent.name,
                payload: {
                    element: 'pending-tx-open',
                    value: 'claim',
                    networkSymbol: account.symbol,
                },
            });

            dispatch(
                openModal({
                    type: 'transaction-detail',
                    txid,
                    descriptor: account.descriptor,
                    symbol: account.symbol,
                    deviceState: account.deviceState,
                    flow: 'detail',
                }),
            );
        },
        [account, analytics, dispatch],
    );

    return (
        <Column width="100%" alignItems="center">
            {currentStep !== 'complete' && isFirmwareModalOpen && (
                <FirmwareUpgradeNeededModal
                    onClose={closeFirmwareModal}
                    onUpdate={updateFirmware}
                    featureName={translationString('TR_EARN_DEFI_YIELD')}
                />
            )}
            <Column gap={24} width="100%" maxWidth={500}>
                {currentStep !== 'complete' && (
                    <>
                        <ContextMessage context={Context.getEarnYield('claim')} />

                        <Text typographyStyle="headline-md" data-testid="@yield/claim/heading">
                            <Translation id="TR_EARN_YIELD_CLAIM_REWARDS" />
                        </Text>

                        {isDisabled && (
                            <YieldDisabledBanner type="claim" content={content} variant={variant} />
                        )}
                    </>
                )}

                {!isFormHidden && (
                    <YieldFlowStepList
                        sequence={YIELD_FLOW_AVAILABLE_STEPS.claim}
                        currentStep={currentStep}
                        steps={{
                            action: {
                                title: <Translation id="TR_EARN_YIELD_CLAIM_REWARDS" />,
                                content: () => (
                                    <>
                                        <Card>
                                            <Column gap={24}>
                                                <Text typographyStyle="body-md-strong">
                                                    <Translation id="TR_EARN_YIELD_BONUS_REWARDS" />
                                                </Text>

                                                {merklRewardsQuery.isError ? (
                                                    <EarnRewardsErrorBanner
                                                        title="TR_EARN_CLAIM_REWARDS_LOAD_ERROR"
                                                        onRetry={() => merklRewardsQuery.refetch()}
                                                    />
                                                ) : (
                                                    <YieldRewardsList
                                                        accountRewards={accountRewards}
                                                        isLoading={isRewardsLoading}
                                                    />
                                                )}
                                            </Column>
                                        </Card>

                                        <YieldClaimFeeWarning
                                            accountRewards={accountRewards}
                                            networkSymbol={account.symbol}
                                            isClaimPending={
                                                !!claimSession.action.pendingTransaction
                                            }
                                        />

                                        {claimSession.error && (
                                            <Banner
                                                intent="warning"
                                                description={
                                                    <Translation id={claimSession.error} />
                                                }
                                            />
                                        )}

                                        <Button
                                            size="large"
                                            width="100%"
                                            isDisabled={
                                                isDisabled ||
                                                isRewardsLoading ||
                                                !accountRewards?.rewards.length ||
                                                isClaiming
                                            }
                                            isLoading={
                                                isClaimSubmitting || merklRewardsQuery.isLoading
                                            }
                                            onClick={handleClaim}
                                            data-testid="@yield/claim/claim-button"
                                        >
                                            <Translation id="TR_EARN_YIELD_CLAIM" />
                                        </Button>
                                        {claimSession.action.pendingTransaction && (
                                            <YieldPendingTransaction
                                                pendingTransaction={
                                                    claimSession.action.pendingTransaction
                                                }
                                                onTxClick={handleTxClick}
                                            />
                                        )}
                                    </>
                                ),
                            },
                            complete: {
                                isListItem: false,
                                content: () => (
                                    <YieldFlowCompleteClaim
                                        rewards={claimSession.result.completedRewards}
                                        networkSymbol={account.symbol}
                                    />
                                ),
                            },
                        }}
                    />
                )}
            </Column>
        </Column>
    );
};
