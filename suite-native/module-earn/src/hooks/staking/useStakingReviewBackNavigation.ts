import { useCallback, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';

import { CommonActions, StackActions, useNavigation } from '@react-navigation/native';

import { type StakingRootState, selectIsStakingAccountActive } from '@suite-common/earn-staking';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { AppTabsRoutes, RootStackRoutes, useDisableIOSGesture } from '@suite-native/navigation';
import { useShowReviewCancellationAlert } from '@suite-native/transaction-management';
import { useFreshRef } from '@trezor/react-utils';

import { resolveStakingHomeRoute } from '../../utils/staking/resolveStakingHomeRoute';
import { useEarnReviewCancellationAnalytics } from '../earn/useEarnReviewCancellationAnalytics';

const CLOSE_FLOW_ACTION_TYPE = StackActions.popToTop().type;
const REVIEW_EXIT_ACTION_TYPES = ['GO_BACK', CLOSE_FLOW_ACTION_TYPE];

type UseStakingReviewBackNavigationParams = {
    accountKey: AccountKey;
    isReviewInProgress: boolean;
    isSigned: boolean;
    isPushing: boolean;
    onCancel: () => void;
    onSuccess: () => void;
};

// Where a staking review goes when it is left, and what leaving means for its transaction. The
// transaction itself is the caller's: it says how far the review got and how to give it up.
export const useStakingReviewBackNavigation = ({
    accountKey,
    isReviewInProgress,
    isSigned,
    isPushing,
    onCancel,
    onSuccess,
}: UseStakingReviewBackNavigationParams) => {
    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );
    const isStakingActive = useSelector((state: StakingRootState) =>
        selectIsStakingAccountActive(state, accountKey),
    );

    const onCancelRef = useFreshRef(onCancel);
    const onSuccessRef = useFreshRef(onSuccess);

    const reportReviewCancellation = useEarnReviewCancellationAnalytics({
        networkSymbol: account?.symbol,
        txType: 'stake',
    });

    const navigation = useNavigation();
    const showReviewCancellationAlert = useShowReviewCancellationAlert();

    useDisableIOSGesture();

    const isCancellationAlertVisibleRef = useRef(false);
    const isReviewNavigationSuccessRef = useRef(false);

    const markReviewNavigationSuccess = useCallback(() => {
        isReviewNavigationSuccessRef.current = true;
    }, []);

    const navigateToStakingHome = useCallback(() => {
        if (!account) {
            navigation.dispatch(StackActions.popToTop());

            return;
        }

        const { name, params } = resolveStakingHomeRoute({ account, isStakingActive });

        navigation.dispatch(
            CommonActions.reset({
                index: 1,
                routes: [
                    {
                        name: RootStackRoutes.AppTabs,
                        params: { screen: AppTabsRoutes.EarnStack },
                    },
                    { name, params },
                ],
            }),
        );
    }, [account, isStakingActive, navigation]);

    useEffect(() => {
        const cleanup = (actionType: string) => {
            if (isSigned && isReviewInProgress && !isPushing) reportReviewCancellation(actionType);
            onCancelRef.current();
        };

        const unsubscribe = navigation.addListener('beforeRemove', e => {
            if (isReviewNavigationSuccessRef.current) {
                onSuccessRef.current();

                return;
            }

            const actionType = e.data.action.type;
            const isClosingWholeFlow = actionType === CLOSE_FLOW_ACTION_TYPE;
            const isLeavingReview = REVIEW_EXIT_ACTION_TYPES.includes(actionType);

            if (!isLeavingReview || !isReviewInProgress) {
                cleanup(actionType);

                // Redirect the close button to the staking home; let plain back/swipe proceed.
                if (isClosingWholeFlow) {
                    e.preventDefault();
                    unsubscribe();
                    navigateToStakingHome();
                }

                return;
            }

            e.preventDefault();

            if (isCancellationAlertVisibleRef.current) {
                return;
            }
            isCancellationAlertVisibleRef.current = true;

            showReviewCancellationAlert().then(({ wasReviewCanceled }) => {
                isCancellationAlertVisibleRef.current = false;

                if (wasReviewCanceled) {
                    cleanup(actionType);
                    unsubscribe();

                    if (isClosingWholeFlow) {
                        navigateToStakingHome();
                    } else {
                        navigation.dispatch(e.data.action);
                    }
                }
            });
        });

        return unsubscribe;
    }, [
        navigation,
        isReviewInProgress,
        isSigned,
        isPushing,
        showReviewCancellationAlert,
        navigateToStakingHome,
        reportReviewCancellation,
        onCancelRef,
        onSuccessRef,
    ]);

    const navigateBack = useCallback(() => {
        navigation.goBack();
    }, [navigation]);

    const closeReview = useCallback(() => {
        navigation.dispatch(StackActions.popToTop());
    }, [navigation]);

    return { navigateBack, closeReview, markReviewNavigationSuccess };
};
