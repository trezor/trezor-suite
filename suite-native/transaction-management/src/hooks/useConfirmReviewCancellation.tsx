import { useCallback } from 'react';

import { useAlert } from '@suite-native/alerts';
import { Translation } from '@suite-native/intl';

type AlertResolveValue = { wasReviewCanceled: boolean };

export const useConfirmReviewCancellation = () => {
    const { showAlert } = useAlert();

    return useCallback(
        (onConfirm?: () => void) =>
            new Promise<AlertResolveValue>(resolve =>
                showAlert({
                    type: 'reviewCancellation',
                    title: <Translation id="transactionManagement.review.cancelAlert.title" />,
                    primaryButtonTitle: <Translation id="generic.buttons.cancel" />,
                    primaryButtonColorProps: { intent: 'critical', priority: 'primary' },
                    secondaryButtonColorProps: { intent: 'critical', priority: 'secondary' },
                    secondaryButtonTitle: (
                        <Translation id="transactionManagement.review.cancelAlert.continueButton" />
                    ),
                    onPressPrimaryButton: () => {
                        onConfirm?.();
                        resolve({ wasReviewCanceled: true });
                    },
                    onPressSecondaryButton: () => resolve({ wasReviewCanceled: false }),
                }),
            ),
        [showAlert],
    );
};
