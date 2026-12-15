import { useState } from 'react';
import { useSelector } from 'react-redux';

import { selectIsEarnPositionsFeedbackClosed, setFlag } from '@suite/flags';
import { type DeviceKey } from '@suite-common/suite-types';
import { Box, GhostContainer, Icon } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { XIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { EarnFlowFeedbackCard } from '#src/components/earn/common/EarnFlowFeedbackCard';

type EarnPositionsFeedbackProps = {
    deviceKey: DeviceKey | undefined;
};

export const EarnPositionsFeedback = ({ deviceKey }: EarnPositionsFeedbackProps) => {
    const isClosed = useSelector(selectIsEarnPositionsFeedbackClosed);
    // Closing applies from the next visit, so the thank-you state stays after sending.
    const [isVisible, setIsVisible] = useState(!isClosed);
    const { dispatch } = useServices(injectDispatch);

    const close = () => dispatch(setFlag({ key: 'isEarnPositionsFeedbackClosed', value: true }));

    const handleDismiss = () => {
        setIsVisible(false);
        close();
    };

    if (!isVisible) {
        return null;
    }

    return (
        <Box position={{ type: 'relative' }} data-testid="@earn/positions/feedback">
            <EarnFlowFeedbackCard
                deviceKey={deviceKey}
                featureTitleId="TR_EARN"
                context="positions"
                feedbackContext={{ feature: 'earn' }}
                onSent={close}
                isStacked
            />

            <Box position={{ type: 'absolute', top: 16, right: 16 }}>
                <GhostContainer
                    padding={4}
                    borderRadius={6}
                    onClick={handleDismiss}
                    data-testid="@earn/positions/feedback/dismiss"
                >
                    <Icon as={XIcon} size={16} intent="neutral" priority="secondary" />
                </GhostContainer>
            </Box>
        </Box>
    );
};
