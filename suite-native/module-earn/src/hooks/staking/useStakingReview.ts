import { useCallback, useMemo } from 'react';
import { useSelector } from 'react-redux';

import { StackActions, useNavigation } from '@react-navigation/native';

import { type DeviceRootState, selectDevicePath, selectSelectedDevice } from '@suite-common/device';
import {
    type StakingRootState,
    getStakingCurrentStep,
    isStakingReviewStep,
    toPrecomposedLevels,
} from '@suite-common/earn-staking';
import {
    type AccountsRootState,
    type FormDraftRootState,
    selectAccountByKey,
    selectFormDraft,
    selectSendFormReviewButtonRequestsCount,
} from '@suite-common/wallet-core';
import { type AccountKey, type FormState } from '@suite-common/wallet-types';
import { getFormDraftKey } from '@suite-common/wallet-utils';
import { injectNativeAnalytics } from '@suite-native/analytics';
import {
    type RootStackParamList,
    type RootStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';
import { useTxValidityTimer } from '@suite-native/transaction-management';
import { useServices } from '@trezor/dependency-injection';
import { isFinalPrecomposedTransaction } from '@trezor/network-module-suite-common-types';

import { type StakingSigningOutcome, useStakingReviewActions } from './useStakingReviewActions';
import { useStakingReviewBackNavigation } from './useStakingReviewBackNavigation';
import { type EarnFormDraftPrefix } from '../../types';
import { reportTransactionCreated } from '../../utils/earn/earnAnalyticsUtils';
import { getStakingReviewAmount } from '../../utils/staking/getStakingReviewAmount';
import {
    getStakingBroadcastReaction,
    getStakingSigningReaction,
} from '../../utils/staking/getStakingReviewReaction';
import { getStakingReviewSummaryState } from '../../utils/staking/getStakingReviewSummaryState';
import { resolveStakingFormRoute } from '../../utils/staking/resolveStakingFormRoute';
import { getStakingFeeLevel } from '../../utils/staking/stakingFeeChoice';
import { selectStakingFlowSession } from '../../utils/staking/stakingFlow';
import { useEarnReviewCancellationAnalytics } from '../earn/useEarnReviewCancellationAnalytics';
import { useEarnReviewReaction } from '../earn/useEarnReviewReaction';
import { useLastValue } from '../earn/useLastValue';

// The device may still be busy with the signing the review just gave up.
const TRANSIENT_DEVICE_ERROR_CODES: readonly string[] = [
    'Device_InvalidState',
    'Method_Interrupted',
];

// Every staking transaction calls a contract or a program, which the event always said.
const TRANSACTION_CREATED_FORM_OPTIONS: FormState['options'] = ['transactionData'];

const isTransientDeviceFailure = (outcome: StakingSigningOutcome) =>
    !outcome.isSigned &&
    outcome.stepError?.code != null &&
    TRANSIENT_DEVICE_ERROR_CODES.includes(outcome.stepError.code);

type StakingReviewRootState = StakingRootState &
    AccountsRootState &
    FormDraftRootState &
    DeviceRootState;

type NavigationProps = StackNavigationProps<RootStackParamList, RootStackRoutes>;

type UseStakingReviewParams = {
    accountKey: AccountKey;
    stakeType: EarnFormDraftPrefix;
    revealConfirmOnTrezorSheet: () => void;
};

/**
 * The review of the step a staking form prepared. Everything it shows is read from the session:
 * the step says whether the device is asked, has signed or the transaction is on its way, and
 * its composed transaction gives the amounts. Nothing of the transaction is kept in the screen.
 */
export const useStakingReview = ({
    accountKey,
    stakeType,
    revealConfirmOnTrezorSheet,
}: UseStakingReviewParams) => {
    const navigation = useNavigation<NavigationProps>();
    const { analytics } = useServices(injectNativeAnalytics);

    const reactToFailure = useEarnReviewReaction(navigation);
    const { sign, giveUpSigning, send, discard } = useStakingReviewActions({
        accountKey,
        stakeType,
    });

    const account = useSelector((state: StakingReviewRootState) =>
        selectAccountByKey(state, accountKey),
    );
    const session = useSelector((state: StakingReviewRootState) =>
        selectStakingFlowSession(state, accountKey, stakeType),
    );
    const feeDraft = useSelector((state: StakingReviewRootState) =>
        selectFormDraft<FormState>(state, getFormDraftKey(stakeType, accountKey)),
    );
    const device = useSelector(selectSelectedDevice);
    const buttonRequestsCount = useSelector((state: StakingReviewRootState) =>
        selectSendFormReviewButtonRequestsCount(state, selectDevicePath(state), account?.symbol),
    );

    const step = session === null ? null : getStakingCurrentStep(session);
    const reviewStep = step !== null && isStakingReviewStep(step) ? step : null;

    const canSign = step?.status === 'composed';

    // A sent transaction leaves the session no step to do. An expired or cancelled signing leaves
    // the step composed again, so the deadline and the amounts outlive the step they came from.
    const isSent = session !== null && step === null;
    const plan = useLastValue(session)?.plan ?? null;
    const quotedStep = useLastValue(step !== null && 'composed' in step ? step : null);
    const lastReviewStep = useLastValue(reviewStep);

    const isDeviceOnlyReview = quotedStep?.review === 'device-only';

    const isSigned = isSent || (reviewStep !== null && reviewStep.status !== 'signing');
    const isSending = isSent || reviewStep?.status === 'broadcasting';

    const feeLevel = lastReviewStep?.feeLevel ?? getStakingFeeLevel(feeDraft);
    const quotedLevel = useMemo(
        () =>
            quotedStep === null ? undefined : toPrecomposedLevels(quotedStep.composed)[feeLevel],
        [quotedStep, feeLevel],
    );
    const fee = isFinalPrecomposedTransaction(quotedLevel) ? quotedLevel.fee : '0';

    const amount =
        plan === null || quotedStep === null
            ? '0'
            : getStakingReviewAmount({ plan, composedStep: quotedStep.composed });

    const summaryState = isSent
        ? 'success'
        : getStakingReviewSummaryState({
              review:
                  session !== null && reviewStep !== null ? { session, step: reviewStep } : null,
              account,
              device,
              buttonRequestsCount,
          });

    const onSign = useCallback(async () => {
        const outcome = await sign();

        if (!outcome.isSigned) reactToFailure(getStakingSigningReaction(outcome));

        return outcome.isSigned;
    }, [sign, reactToFailure]);

    const handleRetry = useCallback(async () => {
        await giveUpSigning();
        revealConfirmOnTrezorSheet();

        const firstOutcome = await sign();
        const outcome = isTransientDeviceFailure(firstOutcome) ? await sign() : firstOutcome;

        if (!outcome.isSigned) reactToFailure(getStakingSigningReaction(outcome));
    }, [giveUpSigning, revealConfirmOnTrezorSheet, sign, reactToFailure]);

    const { closeReview, markReviewNavigationSuccess } = useStakingReviewBackNavigation({
        accountKey,
        isReviewInProgress: reviewStep !== null,
        isSigned,
        isPushing: isSending,
        onCancel: giveUpSigning,
        onSuccess: discard,
    });

    const reportReviewCancellation = useEarnReviewCancellationAnalytics({
        networkSymbol: account?.symbol,
        txType: 'stake',
    });

    const handleExpiredCancel = useCallback(() => {
        // POP also closes failed broadcasts, so record this explicit cancellation before popping.
        if (isSigned) reportReviewCancellation('GO_BACK');
        navigation.pop();
    }, [isSigned, navigation, reportReviewCancellation]);

    const txValidityFlow = useTxValidityTimer({
        networkType: account?.networkType,
        createdTimestamp: lastReviewStep?.signingStartedAt ?? 0,
        isBroadcasting: isSending,
        isTransactionAlreadySigned: isSigned,
        onRetry: handleRetry,
        onCancel: handleExpiredCancel,
    });

    const networkSymbol = account?.symbol;
    const productId = plan?.productId;

    const onSend = useCallback(async () => {
        if (networkSymbol === undefined || !isFinalPrecomposedTransaction(quotedLevel)) {
            return undefined;
        }

        reportTransactionCreated({
            analytics,
            symbol: networkSymbol,
            precomposedTransaction: quotedLevel,
            formState: { options: TRANSACTION_CREATED_FORM_OPTIONS, selectedFee: feeLevel },
            txType: 'stake',
        });

        const outcome = await send();

        if (!outcome.isSent) {
            reactToFailure(getStakingBroadcastReaction(outcome.rejection));

            return undefined;
        }

        markReviewNavigationSuccess();

        const { name, params } = resolveStakingFormRoute({
            accountKey,
            networkSymbol,
            stakeType,
            pendingTransaction: {
                amountInBaseUnits: amount,
                fee,
                productId,
                submittedAt: Date.now(),
                txid: outcome.txid,
            },
        });

        navigation.dispatch(StackActions.popTo(name, params));

        return outcome.txid;
    }, [
        accountKey,
        amount,
        analytics,
        fee,
        feeLevel,
        markReviewNavigationSuccess,
        navigation,
        networkSymbol,
        productId,
        quotedLevel,
        reactToFailure,
        send,
        stakeType,
    ]);

    return {
        canSign,
        isSigned,
        isSending,
        isDeviceOnlyReview,
        amount,
        fee,
        summaryState,
        txValidityFlow,
        sign: onSign,
        send: onSend,
        closeReview,
    };
};
