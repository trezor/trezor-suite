import { type ReactNode } from 'react';

import styled from 'styled-components';

import { setConnectionModal, setConnectionMode, useDevice } from '@suite/device';
import { Translation, type TranslationKey } from '@suite/intl';
import { Button, Column, Paragraph, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

const Container = styled.div`
    display: flex;
    flex-direction: column;
    grid-column: 1 / 3;
    gap: 16px;
`;

export type ReviewButtonProps = {
    isBroadcastEnabled: boolean;
    isDisabled: boolean;
    isLoading: boolean;
    /** Called on click when the device is connected; otherwise the connect-device modal opens. */
    onReview: () => void;
    intent?: 'brand' | 'critical';
    /** Replaces the default "Review & send" / "Sign" text. */
    textId?: TranslationKey;
    secondaryTextId?: TranslationKey;
    tooltip?: ReactNode;
    /** Shown above the button, e.g. a warning the user has to acknowledge first. */
    warning?: ReactNode;
};

export const ReviewButton = ({
    isBroadcastEnabled,
    isDisabled,
    isLoading,
    onReview,
    intent = 'brand',
    textId,
    secondaryTextId,
    tooltip,
    warning,
}: ReviewButtonProps) => {
    const { device, isLocked } = useDevice();
    const { dispatch } = useServices(injectDispatch);

    const isDeviceConnected = device?.connected && device?.available;
    const isDeviceLocked = isDeviceConnected && isLocked();

    const handleClick = () => {
        if (!isDeviceConnected) {
            if (device?.descriptor?.apiType === 'bluetooth') {
                dispatch(setConnectionMode('bluetooth'));
            }
            dispatch(setConnectionModal(true));

            return;
        }
        onReview();
    };

    return (
        <Container>
            {warning}

            <Tooltip content={tooltip}>
                <Button
                    intent={intent}
                    data-testid="@send/review-button"
                    isDisabled={isDisabled || isDeviceLocked || isLoading}
                    onClick={handleClick}
                    minWidth={200}
                    size="large"
                >
                    <Column alignItems="center" gap={4}>
                        <Translation
                            id={
                                textId ??
                                (isBroadcastEnabled
                                    ? 'REVIEW_AND_SEND_TRANSACTION'
                                    : 'SIGN_TRANSACTION')
                            }
                        />
                        {secondaryTextId && (
                            <Paragraph typographyStyle="body-xs">
                                <Translation id={secondaryTextId} />
                            </Paragraph>
                        )}
                    </Column>
                </Button>
            </Tooltip>
        </Container>
    );
};
