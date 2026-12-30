import { useSelector } from 'react-redux';

import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { type TransactionReviewStatefulOutput } from '@suite-common/wallet-types';
import { Button, VStack } from '@suite-native/atoms';
import { useConfirmOnTrezorController } from '@suite-native/confirm-on-trezor';
import { FollowDeviceScreenContent } from '@suite-native/device';
import { Translation, type TxKeyPath } from '@suite-native/intl';
import {
    type RootStackParamList,
    type RootStackRoutes,
    Screen,
    ScreenHeader,
    type StackProps,
} from '@suite-native/navigation';
import { ScrollToEndOnMount } from '@suite-native/scrollview';
import { TransactionReviewScreen, TxValidityTimer } from '@suite-native/transaction-review';

import { StakingTransactionReviewSummaryCard } from '../../components/earn/StakingTransactionReviewSummaryCard';
import { useEarnReviewAutoStart } from '../../hooks/earn/useEarnReviewAutoStart';
import { useStakingReview } from '../../hooks/staking/useStakingReview';
import { useStakingTransactionReviewOutputs } from '../../hooks/staking/useStakingTransactionReviewOutputs';
import { type EarnFormDraftPrefix } from '../../types';

const actionButtonTranslationId: Record<EarnFormDraftPrefix, TxKeyPath> = {
    stake: 'earn.stakeTransactionDataReviewScreen.viewTransactionButton',
    unstake: 'earn.unstakeTransactionDataReviewScreen.viewTransactionButton',
    claim: 'earn.claimTransactionDataReviewScreen.viewTransactionButton',
};

const actionButtonDataTestId: Record<EarnFormDraftPrefix, string> = {
    stake: '@earn/stake-now',
    unstake: '@earn/unstake-now',
    claim: '@earn/claim-now',
};

type StakingTransactionDataReviewScreenProps = StackProps<
    RootStackParamList,
    RootStackRoutes.StakingTransactionDataReview
>;

export const StakingTransactionDataReviewScreen = ({
    route,
}: StakingTransactionDataReviewScreenProps) => {
    const { accountKey, stakeType } = route.params;

    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );
    const { confirmOnTrezorRef, revealConfirmOnTrezorSheet, closeSheet } =
        useConfirmOnTrezorController();

    const review = useStakingReview({ accountKey, stakeType, revealConfirmOnTrezorSheet });
    const { isSigned, isSending, txValidityFlow } = review;

    const outputs = useStakingTransactionReviewOutputs({ account, stakeType });

    useEarnReviewAutoStart({
        handleSign: review.sign,
        isSigned,
        canStart: review.canSign,
        onDeviceReviewReady: revealConfirmOnTrezorSheet,
        onSignFailed: closeSheet,
    });

    if (review.isDeviceOnlyReview) {
        const timer = txValidityFlow.showTimer && (
            <TxValidityTimer
                secondsLeft={txValidityFlow.secondsLeft}
                isPastDeadline={txValidityFlow.isPastDeadline}
                isBroadcasting={txValidityFlow.isBroadcasting}
                onRetry={txValidityFlow.onRetry}
                isRetryDisabled={txValidityFlow.isRetryDisabled}
                retryTestID="@earn/follow-device-retry"
            />
        );

        return (
            <Screen
                isScrollable={false}
                header={
                    <ScreenHeader
                        closeActionType="back"
                        closeAction={review.closeReview}
                        rightIcon={timer}
                        isRightIconInline
                    />
                }
            >
                <VStack flex={1} justifyContent="center" spacing="sp24">
                    <FollowDeviceScreenContent
                        titleTxKey="earn.unstakeTransactionDataReviewScreen.followDeviceInstructions"
                        isTxSigned={isSigned}
                    />

                    {isSigned && (
                        <ScrollToEndOnMount>
                            <Button
                                isLoading={isSending}
                                isDisabled={txValidityFlow.isPastDeadline}
                                onPress={review.send}
                                testID={actionButtonDataTestId[stakeType]}
                            >
                                <Translation id={actionButtonTranslationId[stakeType]} />
                            </Button>
                        </ScrollToEndOnMount>
                    )}
                </VStack>
            </Screen>
        );
    }

    // The device confirms the whole staking intent as one step, then its summary.
    const reviewOutputs: TransactionReviewStatefulOutput[] = [
        {
            type: 'data',
            value: stakeType,
            state: review.summaryState === undefined ? 'active' : 'success',
        },
    ];

    return (
        <TransactionReviewScreen
            accountKey={accountKey}
            reviewOutputs={reviewOutputs}
            titleTranslationId="earn.earnReviewTitle"
            summaryTranslationId="transactionManagement.review.outputs.summary.label"
            sendButtonTranslationId={actionButtonTranslationId[stakeType]}
            sendButtonTestId={actionButtonDataTestId[stakeType]}
            isTransactionAlreadySigned={isSigned}
            onSendTransaction={review.send}
            renderSummaryItem={({ onLayout }) => (
                <StakingTransactionReviewSummaryCard
                    accountKey={accountKey}
                    stakeType={stakeType}
                    amount={review.amount}
                    fee={review.fee}
                    outputState={review.summaryState}
                    onLayout={onLayout}
                />
            )}
            txValidityFlow={txValidityFlow}
            sheetController={{ closeSheet, confirmOnTrezorRef, revealConfirmOnTrezorSheet }}
            isManualSheetControlEnabled
            isBackInterceptorEnabled={false}
            closeActionType="close"
            closeAction={review.closeReview}
            outputTitleOverride={outputs.getOutputTitle}
            outputOverride={outputs.getOutputValue}
        />
    );
};
