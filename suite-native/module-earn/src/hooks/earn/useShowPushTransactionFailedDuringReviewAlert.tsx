import { useCallback } from 'react';

import { StackActions, useNavigation } from '@react-navigation/native';

import { useAlert } from '@suite-native/alerts';
import { Translation, type TxKeyPath } from '@suite-native/intl';

export type ReviewAlertKind =
    'pushFailed' | 'pendingConflict' | 'signFailed' | 'deviceMismatch' | 'preparationFailed';

type AlertKeys = {
    title: TxKeyPath;
    description: TxKeyPath;
};

const translationKeys = {
    signFailed: {
        title: 'earn.earnReviewAlerts.notSigned.title',
        description: 'earn.earnReviewAlerts.notSigned.description',
    },
    deviceMismatch: {
        title: 'earn.earnReviewAlerts.notSigned.title',
        description: 'earn.earnReviewAlerts.notSigned.differentWalletDescription',
    },
    pushFailed: {
        title: 'earn.earnReviewAlerts.notSubmitted.title',
        description: 'earn.earnReviewAlerts.notSubmitted.description',
    },
    pendingConflict: {
        title: 'earn.earnReviewAlerts.notSubmitted.title',
        description: 'earn.earnReviewAlerts.notSubmitted.pendingTransactionDescription',
    },
    preparationFailed: {
        title: 'generic.unknownError',
        description: 'transactionManagement.precomposedTransaction.errors.stakeTxPreparationFailed',
    },
} as const satisfies Record<ReviewAlertKind, AlertKeys>;

export const useShowPushTransactionFailedDuringReviewAlert = () => {
    const { showAlert } = useAlert();
    const navigation = useNavigation();

    const handleGoBack = useCallback(() => {
        navigation.dispatch(StackActions.pop());
    }, [navigation]);

    const showReviewAlert = useCallback(
        (kind: ReviewAlertKind) => {
            const alertKeys = translationKeys[kind];

            showAlert({
                title: <Translation id={alertKeys.title} />,
                description: <Translation id={alertKeys.description} />,
                primaryButtonTitle: <Translation id="generic.buttons.goBack" />,
                primaryButtonColorProps: { intent: 'critical', priority: 'primary' },
                onPressPrimaryButton: handleGoBack,
            });
        },
        [handleGoBack, showAlert],
    );

    return { showReviewAlert };
};
